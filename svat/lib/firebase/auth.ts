import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  verifyPasswordResetCode,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { ROLE_COOKIE, SESSION_COOKIE } from "../auth/session";
import { validateLoginForm, validateSignupForm } from "../auth/validation";
import {
  getClientAuth,
  getClientDb,
  isFirebaseConfigured,
  FIREBASE_SETUP_MESSAGE,
} from "./client";
import { resolveUserRole } from "../firestore/roles";
import type { UserRole } from "../types";
import {
  bindAccessCodeToAccount,
  normalizeAccessCode,
  repairStudentEnrollment,
  saveStudentAccessCodeHint,
  verifyAccessCode,
  verifyUserAccessCode,
} from "../firestore/accessCodes";

/** Best-effort profile/enrollment work must never block a successful login. */
const LOGIN_ENRICH_TIMEOUT_MS = 4000;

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

function expireLegacyCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

/**
 * Establish the server-side session. The session cookie is minted, signed, and
 * set as httpOnly by the server so the client can never forge it. We only send
 * a freshly-issued Firebase ID token for the server to verify.
 *
 * Resolves with the role embedded in the new server session.
 */
let inFlightSessionSync: {
  uid: string;
  promise: Promise<"admin" | "student">;
} | null = null;

async function performSessionSync(user: User): Promise<"admin" | "student"> {
  const idToken = await user.getIdToken();

  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
    credentials: "same-origin",
  });

  const data = (await response.json().catch(() => null)) as
    | { error?: string; role?: string }
    | null;

  if (!response.ok) {
    throw new Error(data?.error ?? "Failed to establish session");
  }

  // Confirm the browser actually stored the httpOnly cookie. Without this,
  // a rejected cookie (e.g. Secure cookie on plain HTTP) would leave the
  // client authenticated while the proxy keeps bouncing protected routes.
  const verification = await fetch("/api/auth/session", {
    credentials: "same-origin",
    cache: "no-store",
  });
  const verified = (await verification.json().catch(() => null)) as
    | { authenticated?: boolean }
    | null;

  if (!verification.ok || !verified?.authenticated) {
    throw new Error(
      "Your session could not be saved in this browser. Please try again.",
    );
  }

  return data?.role === "admin" ? "admin" : "student";
}

export async function syncSessionToServer(user: User): Promise<"admin" | "student"> {
  if (inFlightSessionSync && inFlightSessionSync.uid === user.uid) {
    return inFlightSessionSync.promise;
  }

  const promise = performSessionSync(user);
  inFlightSessionSync = { uid: user.uid, promise };

  try {
    return await promise;
  } finally {
    if (inFlightSessionSync?.promise === promise) {
      inFlightSessionSync = null;
    }
  }
}

export async function setSessionCookie(user: User): Promise<"admin" | "student"> {
  return syncSessionToServer(user);
}

export function clearSessionCookie() {
  // Session cookie is httpOnly (server-owned); only legacy client cookies here.
  expireLegacyCookie(SESSION_COOKIE);
  expireLegacyCookie(ROLE_COOKIE);
}

export async function clearServerSession() {
  clearSessionCookie();
  try {
    await fetch("/api/auth/session", { method: "DELETE" });
  } catch {
    // Ignore network errors during sign out cleanup.
  }
}

async function ensureUserProfile(
  user: User,
  displayName?: string,
  accessCodeUsed?: string,
) {
  const ref = doc(getClientDb(), "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    if (!accessCodeUsed) {
      return;
    }

    await setDoc(ref, {
      email: user.email ?? "",
      displayName: displayName ?? user.displayName ?? "Student",
      role: "student",
      accessCodeUsed,
      createdAt: serverTimestamp(),
    });
    return;
  }

  const data = snap.data();
  if (accessCodeUsed && !data.accessCodeUsed) {
    await setDoc(ref, { accessCodeUsed }, { merge: true });
  }
}

export async function signUp(
  email: string,
  password: string,
  displayName: string,
  confirmPassword?: string,
  accessCode?: string,
) {
  if (!isFirebaseConfigured()) {
    throw new Error(FIREBASE_SETUP_MESSAGE);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = displayName.trim();
  const normalizedCode = normalizeAccessCode(accessCode ?? "");

  const validationError = validateSignupForm({
    name: normalizedName,
    email: normalizedEmail,
    password,
    confirmPassword: confirmPassword ?? password,
    accessCode: normalizedCode,
  });
  if (validationError) {
    throw new Error(validationError);
  }

  await verifyAccessCode(normalizedCode, normalizedEmail);

  const credential = await createUserWithEmailAndPassword(
    getClientAuth(),
    normalizedEmail,
    password,
  );

  await updateProfile(credential.user, { displayName: normalizedName });

  try {
    await bindAccessCodeToAccount(
      normalizedCode,
      credential.user.uid,
      normalizedEmail,
      normalizedName,
    );

    saveStudentAccessCodeHint(normalizedCode);
    await setSessionCookie(credential.user);
    return credential.user;
  } catch (error) {
    try {
      await deleteUser(credential.user);
    } catch {
      await firebaseSignOut(getClientAuth());
    }
    throw error;
  }
}

export interface SignInResult {
  user: User;
  role: UserRole;
}

export async function signIn(
  email: string,
  password: string,
  accessCode?: string,
  options?: { requireAccessCode?: boolean },
): Promise<SignInResult> {
  if (!isFirebaseConfigured()) {
    throw new Error(FIREBASE_SETUP_MESSAGE);
  }

  const requireAccessCode = options?.requireAccessCode ?? true;
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedCode = normalizeAccessCode(accessCode ?? "");

  const validationError = validateLoginForm(
    {
      email: normalizedEmail,
      password,
      accessCode: normalizedCode,
    },
    { requireAccessCode },
  );
  if (validationError) {
    throw new Error(validationError);
  }

  const credential = await signInWithEmailAndPassword(
    getClientAuth(),
    normalizedEmail,
    password,
  );

  // Establish the server-side session before anything else. The proxy protects
  // /user and /admin using this cookie, so a failure here must surface to the
  // user rather than silently redirecting into a login <-> dashboard bounce.
  const sessionRole = await setSessionCookie(credential.user);

  // Firebase auth and the server session are now established. Everything
  // below is best-effort and time-bounded so Firestore hiccups cannot block the
  // user from reaching the dashboard. Firestore rules still enforce enrollment.
  const role = await withTimeout(
    resolveUserRole(credential.user.uid, credential.user.email),
    LOGIN_ENRICH_TIMEOUT_MS,
    sessionRole,
  ).catch(() => sessionRole);

  if (requireAccessCode && role !== "admin") {
    await withTimeout(
      verifyUserAccessCode(credential.user.uid, normalizedCode),
      LOGIN_ENRICH_TIMEOUT_MS,
      undefined,
    ).catch((error) => {
      // Non-fatal: enrollment is enforced by Firestore rules downstream.
      console.warn("Access code verification best-effort failed:", error);
    });
  }

  await withTimeout(
    (async () => {
      await ensureUserProfile(
        credential.user,
        undefined,
        role !== "admin" ? normalizedCode : undefined,
      );
      if (role !== "admin") {
        await repairStudentEnrollment(credential.user.uid, normalizedCode);
        if (normalizedCode) {
          saveStudentAccessCodeHint(normalizedCode);
        }
      }
    })(),
    LOGIN_ENRICH_TIMEOUT_MS,
    undefined,
  ).catch((error) => {
    // Login should still succeed even if profile/enrollment writes fail.
    console.warn("Profile/enrollment sync best-effort failed:", error);
  });

  return { user: credential.user, role };
}

export async function resetPassword(email: string) {
  if (!isFirebaseConfigured()) {
    throw new Error(FIREBASE_SETUP_MESSAGE);
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error("Please enter your email address.");
  }

  await sendPasswordResetEmail(getClientAuth(), normalizedEmail);
}

export async function verifyResetCode(code: string): Promise<string> {
  if (!isFirebaseConfigured()) {
    throw new Error(FIREBASE_SETUP_MESSAGE);
  }
  return verifyPasswordResetCode(getClientAuth(), code);
}

export async function confirmResetPassword(code: string, newPassword: string): Promise<void> {
  if (!isFirebaseConfigured()) {
    throw new Error(FIREBASE_SETUP_MESSAGE);
  }
  await confirmPasswordReset(getClientAuth(), code, newPassword);
}

export async function signOut() {
  await clearServerSession();
  if (isFirebaseConfigured()) {
    await firebaseSignOut(getClientAuth());
  }
}
