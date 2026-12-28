"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { setSessionCookie } from "@/lib/firebase/auth";
import { resolveUserRole } from "@/lib/firestore/roles";

function AuthGateLoading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center text-on-surface">
      <span className="material-symbols-outlined animate-spin text-3xl text-secondary">
        sync
      </span>
      <p className="text-sm text-on-surface-variant">{label}</p>
    </div>
  );
}

/** Redirect logged-in admins away from the admin login page. */
export function AdminGuestOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, firebaseReady } = useAuth();
  const [redirecting, setRedirecting] = useState(false);
  const [checked, setChecked] = useState(false);
  const attemptedUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!firebaseReady || !user) {
      attemptedUidRef.current = null;
      setChecked(false);
      return;
    }

    if (attemptedUidRef.current === user.uid) return;
    attemptedUidRef.current = user.uid;

    let cancelled = false;
    setChecked(false);

    void (async () => {
      try {
        const role = await resolveUserRole(user.uid, user.email);
        if (cancelled) return;

        if (role !== "admin") {
          // Signed in as a student: show the admin login form (they can sign in
          // with an admin account, which replaces the current Firebase user).
          setChecked(true);
          return;
        }

        const sessionRole = await setSessionCookie(user);
        if (cancelled) return;

        if (sessionRole === "admin") {
          setRedirecting(true);
          window.location.replace("/admin");
        } else {
          setChecked(true);
        }
      } catch (error) {
        if (cancelled) return;
        console.warn("Admin guest session check failed:", error);
        setChecked(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseReady, user, router]);

  if (!firebaseReady) {
    return <>{children}</>;
  }

  if (loading && !user) {
    return <AuthGateLoading />;
  }

  if (user && !checked) {
    return (
      <AuthGateLoading label={redirecting ? "Redirecting..." : "Loading..."} />
    );
  }

  return <>{children}</>;
}
