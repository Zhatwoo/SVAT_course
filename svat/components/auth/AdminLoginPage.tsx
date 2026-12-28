"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import AuthSplitLayout, {
  AuthAsideFeatures,
  AuthAsideFootnote,
  AuthAsideHero,
  AuthMobileBrand,
  AuthPageHeader,
} from "@/components/auth/AuthSplitLayout";
import { resetPassword, signIn, signOut } from "@/lib/firebase/auth";
import { getFirebaseErrorMessage } from "@/lib/firebase/errors";

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [serverConfigured, setServerConfigured] = useState(true);

  useEffect(() => {
    fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as
          | { serverConfigured?: boolean }
          | null;
        if (data && typeof data.serverConfigured === "boolean") {
          setServerConfigured(data.serverConfigured);
        }
      })
      .catch(() => {
        // Ignore — login can still be attempted.
      });
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setResetSent(false);

    const form = new FormData(e.currentTarget);
    const email = (form.get("email") as string).trim();
    const password = form.get("password") as string;

    try {
      const { role } = await signIn(email, password, undefined, {
        requireAccessCode: false,
      });

      if (role !== "admin") {
        await signOut();
        setError("Access denied. This account does not have administrator privileges.");
        return;
      }

      window.location.replace("/admin");
    } catch (err) {
      setError(
        getFirebaseErrorMessage(err, "Invalid email or password. Please try again."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const emailInput = document.getElementById("admin-email") as HTMLInputElement | null;
    const email = emailInput?.value.trim();
    if (!email) {
      setError("Enter your email above, then click Forgot Password.");
      return;
    }

    setError("");
    setResetSent(false);
    setIsLoading(true);
    try {
      await resetPassword(email);
      setResetSent(true);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, "Could not send reset email."));
    } finally {
      setIsLoading(false);
    }
  };

  const adminFeatures = [
    {
      icon: "video_library",
      title: "Curriculum",
      description: "Upload and organize lessons, chapters, and courses.",
    },
    {
      icon: "group",
      title: "Admins & access",
      description: "Register admins and generate student access codes.",
    },
  ];

  return (
    <AuthSplitLayout
      aside={
        <>
          <AuthAsideHero
            description="Sign in to manage courses, chapters, episodes, and administrator accounts for One Traders."
            title="Manage your platform."
          />
          <AuthAsideFeatures items={adminFeatures} />
          <AuthAsideFootnote>Authorized personnel only.</AuthAsideFootnote>
        </>
      }
      footer={
        <footer className="mt-8 w-full border-t border-outline-variant pt-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-label-sm text-outline">
              © 2026 One Traders Admin
            </p>
            <Link
              className="text-label-sm text-outline transition-colors hover:text-secondary"
              href="/auth/login"
            >
              Back to site
            </Link>
          </div>
        </footer>
      }
    >
      <AuthMobileBrand />
      <AuthPageHeader
        description="Enter your administrator credentials to access the dashboard."
        title="Admin sign in"
      />

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <label className="field-label" htmlFor="admin-email">
            Admin Email
          </label>
          <div className="input-icon-group relative">
            <span className="input-icon material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-outline">
              mail
            </span>
            <input
              autoComplete="email"
              className="field-input py-3.5 pl-10 pr-4 text-body-md"
              id="admin-email"
              name="email"
              placeholder="admin@example.com"
              required
              type="email"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="field-label" htmlFor="admin-password">
              Password
            </label>
            <button
              className="text-label-sm font-medium text-secondary hover:underline"
              onClick={handleForgotPassword}
              type="button"
            >
              Forgot password?
            </button>
          </div>
          <div className="input-icon-group relative">
            <span className="input-icon material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-outline">
              lock
            </span>
            <input
              autoComplete="current-password"
              className="field-input py-3.5 pl-10 pr-10 text-body-md"
              id="admin-password"
              name="password"
              placeholder="••••••••"
              required
              type={showPassword ? "text" : "password"}
            />
            <button
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-outline transition-colors hover:text-primary"
              onClick={() => setShowPassword((prev) => !prev)}
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">
                {showPassword ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
        </div>

        {resetSent && (
          <p className="rounded-xl border border-tertiary/30 bg-tertiary-container/40 px-4 py-3 text-body-sm text-on-tertiary-container">
            Password reset email sent. Check your inbox.
          </p>
        )}

        {!serverConfigured && (
          <p
            className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
            role="alert"
          >
            Deployment misconfiguration: set SESSION_SECRET in Vercel project
            settings, then redeploy.
          </p>
        )}

        {error && (
          <p
            className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-body-sm text-on-error-container"
            role="alert"
          >
            {error}
          </p>
        )}

        <button
          className="w-full rounded-xl bg-secondary py-3.5 text-label-md font-semibold text-on-secondary transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-70"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="material-symbols-outlined animate-spin text-[20px]">
                progress_activity
              </span>
              Signing in...
            </span>
          ) : (
            "Sign in as admin"
          )}
        </button>
      </form>

      <div className="mt-7 text-center">
        <p className="text-body-sm text-on-surface-variant">
          Student account?{" "}
          <Link
            className="font-semibold text-secondary hover:underline"
            href="/auth/login"
          >
            Student login
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
