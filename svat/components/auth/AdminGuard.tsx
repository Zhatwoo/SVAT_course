"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { clearServerSession } from "@/lib/firebase/auth";
import { getClientAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import type { User } from "firebase/auth";

function AdminLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <span className="material-symbols-outlined animate-spin text-secondary">
        sync
      </span>
    </div>
  );
}

function getLiveUser(): User | null {
  if (typeof window === "undefined" || !isFirebaseConfigured()) return null;
  return getClientAuth().currentUser;
}

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, role, loading, firebaseReady } = useAuth();
  const liveUser = firebaseReady ? getLiveUser() : null;
  const effectiveUser = user ?? liveUser;
  const resolvingAuth = loading && !effectiveUser;

  useEffect(() => {
    if (!firebaseReady || resolvingAuth) return;

    if (!effectiveUser) {
      // Clear any stale server session before heading to the admin login page
      // so the proxy does not bounce us straight back to /admin.
      let cancelled = false;
      void (async () => {
        await clearServerSession();
        if (!cancelled) router.replace("/admin/login?next=/admin");
      })();
      return () => {
        cancelled = true;
      };
    }

    if (role !== null && role !== "admin") {
      router.replace("/user");
    }
  }, [firebaseReady, resolvingAuth, effectiveUser, role, router]);

  if (!firebaseReady) {
    return <>{children}</>;
  }

  if (resolvingAuth) {
    return <AdminLoadingScreen />;
  }

  if (!effectiveUser) {
    return <AdminLoadingScreen />;
  }

  if (role === null || role !== "admin") {
    return <AdminLoadingScreen />;
  }

  return <>{children}</>;
}
