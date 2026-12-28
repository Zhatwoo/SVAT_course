"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { getClientAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import {
  clearServerSession,
  setSessionCookie,
  signOut as firebaseSignOut,
} from "@/lib/firebase/auth";
import { getUserProfile } from "@/lib/firestore/users";
import {
  readStudentAccessCodeHint,
  repairStudentEnrollment,
} from "@/lib/firestore/accessCodes";
import { resolveUserRole } from "@/lib/firestore/roles";
import type { UserProfile, UserRole } from "@/lib/types";

const AUTH_PROFILE_TIMEOUT_MS = 6000;

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function getLiveFirebaseUser(): User | null {
  if (typeof window === "undefined" || !isFirebaseConfigured()) return null;
  return getClientAuth().currentUser;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  firebaseReady: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  firebaseReady = isFirebaseConfigured(),
}: {
  children: React.ReactNode;
  firebaseReady?: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessionRole, setSessionRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(firebaseReady);

  // Read the current server session role once (useful for admins whose
  // Firestore role document may not be readable from the client).
  useEffect(() => {
    if (!firebaseReady) return;

    let cancelled = false;

    fetch("/api/auth/session", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as
          | { authenticated?: boolean; role?: UserRole }
          | null;
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        if (
          data?.authenticated &&
          (data.role === "admin" || data.role === "student")
        ) {
          setSessionRole(data.role);
        }
      })
      .catch(() => {
        // Session lookup is best-effort; Firebase auth remains the source of truth.
      });

    return () => {
      cancelled = true;
    };
  }, [firebaseReady]);

  useEffect(() => {
    if (!firebaseReady) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const unsubscribe = onAuthStateChanged(getClientAuth(), (firebaseUser) => {
      if (cancelled) return;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setSessionRole(null);
        setLoading(false);
        return;
      }

      // Show the user immediately so guards do not treat an authenticated user
      // as signed out while their profile is still loading.
      setUser(firebaseUser);
      setLoading(true);

      // Keep the httpOnly server session in sync (e.g. restored Firebase
      // sessions after a refresh, or when the cookie is missing/near expiry).
      void setSessionCookie(firebaseUser)
        .then((serverRole) => {
          if (!cancelled) setSessionRole(serverRole);
        })
        .catch((error) => {
          if (!cancelled) {
            console.warn("Session cookie sync failed:", error);
          }
        });

      void (async () => {
        let userProfile: UserProfile | null = null;
        let resolvedRole: UserRole = "student";

        try {
          [userProfile, resolvedRole] = await withTimeout(
            Promise.all([
              getUserProfile(firebaseUser.uid),
              resolveUserRole(firebaseUser.uid, firebaseUser.email),
            ]),
            AUTH_PROFILE_TIMEOUT_MS,
            [null, "student" as UserRole],
          );
        } catch {
          // Keep the session even if Firestore profile/role lookups fail.
        }

        if (resolvedRole === "student" && !userProfile?.accessCodeUsed?.trim()) {
          try {
            const syncedCode = await withTimeout(
              repairStudentEnrollment(
                firebaseUser.uid,
                readStudentAccessCodeHint(),
              ),
              AUTH_PROFILE_TIMEOUT_MS,
              null,
            );

            if (syncedCode) {
              userProfile = userProfile
                ? { ...userProfile, accessCodeUsed: syncedCode }
                : {
                    uid: firebaseUser.uid,
                    email: firebaseUser.email ?? "",
                    displayName: firebaseUser.displayName ?? "Student",
                    role: "student",
                    accessCodeUsed: syncedCode,
                    createdAt: {} as UserProfile["createdAt"],
                  };
            } else {
              const refreshed = await getUserProfile(firebaseUser.uid).catch(
                () => null,
              );
              if (refreshed?.accessCodeUsed) {
                userProfile = refreshed;
              }
            }
          } catch {
            // Enrollment sync is best-effort.
          }
        }

        if (cancelled) return;

        setProfile(
          userProfile
            ? { ...userProfile, role: resolvedRole }
            : {
                uid: firebaseUser.uid,
                email: firebaseUser.email ?? "",
                displayName: firebaseUser.displayName ?? "Student",
                role: resolvedRole,
                createdAt: {} as UserProfile["createdAt"],
              },
        );
        setLoading(false);
      })();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [firebaseReady]);

  const signOut = useCallback(async () => {
    setUser(null);
    setProfile(null);
    setSessionRole(null);
    setLoading(false);
    await firebaseSignOut();
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const role: UserRole | null =
      sessionRole === "admin" || profile?.role === "admin"
        ? "admin"
        : (profile?.role ?? sessionRole ?? null);

    return {
      user,
      profile,
      role,
      loading,
      firebaseReady,
      signOut,
    };
  }, [user, profile, sessionRole, loading, firebaseReady, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <span className="material-symbols-outlined animate-spin text-secondary">
        sync
      </span>
    </div>
  );
}

export function RouteGuard({
  children,
  requiredRole,
  loginPath = "/auth/login",
}: {
  children: React.ReactNode;
  requiredRole?: UserRole;
  loginPath?: string;
}) {
  const { user, role, loading, firebaseReady } = useAuth();
  const router = useRouter();
  // `currentUser` is set as soon as Firebase sign-in resolves, even before
  // onAuthStateChanged has updated context state. Use it to avoid bouncing a
  // freshly signed-in user back to the login page.
  const liveUser = firebaseReady ? getLiveFirebaseUser() : null;
  const effectiveUser = user ?? liveUser;

  // Still resolving the initial Firebase auth state.
  const resolvingAuth = loading && !effectiveUser;

  useEffect(() => {
    if (!firebaseReady || resolvingAuth) return;

    if (!effectiveUser) {
      // Clear any stale server session cookie before sending the user to the
      // guest login page so the proxy does not bounce them back to /user.
      let cancelled = false;
      void (async () => {
        await clearServerSession();
        if (!cancelled) router.replace(loginPath);
      })();
      return () => {
        cancelled = true;
      };
    }

    if (requiredRole && role !== null && role !== requiredRole) {
      router.replace(role === "admin" ? "/admin" : "/user");
    }
  }, [
    firebaseReady,
    resolvingAuth,
    effectiveUser,
    role,
    requiredRole,
    loginPath,
    router,
  ]);

  if (!firebaseReady) {
    return <>{children}</>;
  }

  if (resolvingAuth) {
    return <AuthLoadingScreen />;
  }

  if (!effectiveUser) {
    return <AuthLoadingScreen />;
  }

  if (requiredRole && role === null) {
    return <AuthLoadingScreen />;
  }

  if (requiredRole && role !== requiredRole) {
    return <AuthLoadingScreen />;
  }

  return <>{children}</>;
}
