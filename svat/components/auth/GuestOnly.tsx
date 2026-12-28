"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { setSessionCookie } from "@/lib/firebase/auth";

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

/**
 * Guest-only gate for /auth/* pages.
 *
 * - Unauthenticated: render the login/signup form immediately.
 * - Authenticated: make sure the server session cookie exists, then redirect to
 *   the right dashboard. Waiting for the cookie avoids a bounce from the proxy.
 */
export function GuestOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, firebaseReady } = useAuth();
  const [redirecting, setRedirecting] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);
  const attemptedUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!firebaseReady || !user) {
      attemptedUidRef.current = null;
      setSyncFailed(false);
      return;
    }

    if (attemptedUidRef.current === user.uid) return;
    attemptedUidRef.current = user.uid;

    let cancelled = false;
    setSyncFailed(false);

    setSessionCookie(user)
      .then((role) => {
        if (cancelled) return;
        setRedirecting(true);
        window.location.replace(role === "admin" ? "/admin" : "/user");
      })
      .catch((error) => {
        if (cancelled) return;
        console.warn("Could not sync server session:", error);
        attemptedUidRef.current = null;
        setSyncFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [firebaseReady, user, router]);

  if (!firebaseReady) {
    return <>{children}</>;
  }

  // Waiting for Firebase to restore (or confirm the absence of) a session.
  if (loading && !user) {
    return <AuthGateLoading />;
  }

  if (user) {
    if (syncFailed) {
      return <>{children}</>;
    }
    return (
      <AuthGateLoading label={redirecting ? "Redirecting..." : "Loading..."} />
    );
  }

  return <>{children}</>;
}
