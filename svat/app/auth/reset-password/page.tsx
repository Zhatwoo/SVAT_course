"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FormEvent } from "react";
import AuthSplitLayout, {
  AuthAsideFootnote,
  AuthAsideHero,
  AuthMobileBrand,
  AuthPageHeader,
} from "@/components/auth/AuthSplitLayout";
import { confirmResetPassword, verifyResetCode } from "@/lib/firebase/auth";
import { getFirebaseErrorMessage } from "@/lib/firebase/errors";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const oobCode = searchParams.get("oobCode");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [validCode, setValidCode] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!oobCode) {
      return;
    }
    let cancelled = false;
    verifyResetCode(oobCode)
      .then((userEmail) => {
        if (!cancelled) {
          setEmail(userEmail);
          setValidCode(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            getFirebaseErrorMessage(err, "This reset link is invalid or has expired. Please request a new one.")
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [oobCode]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!oobCode || !validCode) return;

    setIsLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const password = form.get("password") as string;
    const confirmPassword = form.get("confirm-password") as string;

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setIsLoading(false);
      return;
    }

    try {
      await confirmResetPassword(oobCode, password);
      setSuccess(true);
    } catch (err) {
      setError(
        getFirebaseErrorMessage(err, "Failed to reset password. The link may have expired.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <AuthSplitLayout
        aside={
          <>
            <AuthAsideHero
              title="Password reset successful"
              description="Your password has been updated. You can now sign in with your new password."
            />
            <AuthAsideFootnote>Secure access restored</AuthAsideFootnote>
          </>
        }
      >
        <AuthMobileBrand />
        <AuthPageHeader
          title="Password updated"
          description="Your new password has been saved."
        />
        <div className="space-y-lg text-center">
          <div className="flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-tertiary-container">
              <span className="material-symbols-outlined text-[40px] text-on-tertiary-container">
                check_circle
              </span>
            </div>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Your password has been successfully reset.
          </p>
          <Link
            className="inline-flex items-center gap-sm rounded-xl bg-secondary px-lg py-3.5 font-label-md text-label-md text-white shadow-lg shadow-secondary/20 transition-all hover:bg-on-secondary-fixed-variant"
            href="/auth/login"
          >
            <span className="material-symbols-outlined text-[18px]">login</span>
            Sign in
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  if (!validCode && !error) {
    return (
      <AuthSplitLayout
        aside={
          <>
            <AuthAsideHero
              title="Verifying reset link..."
              description="Please wait while we validate your password reset link."
            />
            <AuthAsideFootnote> </AuthAsideFootnote>
          </>
        }
      >
        <AuthMobileBrand />
        <AuthPageHeader
          title="Verifying..."
          description="Please wait while we validate your reset link."
        />
        <div className="flex min-h-[300px] items-center justify-center">
          <span className="material-symbols-outlined animate-spin text-secondary text-5xl">
            sync
          </span>
        </div>
      </AuthSplitLayout>
    );
  }

  if (!validCode && error) {
    return (
      <AuthSplitLayout
        aside={
          <>
            <AuthAsideHero
              title="Invalid reset link"
              description="This password reset link is invalid or has expired."
            />
            <AuthAsideFootnote>Request a new link to continue</AuthAsideFootnote>
          </>
        }
      >
        <AuthMobileBrand />
        <AuthPageHeader
          title="Link expired"
          description="The password reset link is no longer valid."
        />
        <div className="space-y-lg text-center">
          <div className="flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-error-container">
              <span className="material-symbols-outlined text-[40px] text-on-error-container">
                error
              </span>
            </div>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">{error}</p>
          <Link
            className="inline-flex items-center gap-sm rounded-xl bg-secondary px-lg py-3.5 font-label-md text-label-md text-white shadow-lg shadow-secondary/20 transition-all hover:bg-on-secondary-fixed-variant"
            href="/auth/login"
          >
            <span className="material-symbols-outlined text-[18px]">login</span>
            Back to sign in
          </Link>
          <Link
            className="inline-flex items-center gap-sm font-label-sm text-label-sm font-semibold text-secondary hover:underline"
            href="/auth/login"
          >
            Request new reset email
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      aside={
        <>
          <AuthAsideHero
            title="Reset your password"
            description="Enter a new password for your account. Make sure it's strong and memorable."
          />
          <AuthAsideFootnote>Your security matters to us</AuthAsideFootnote>
        </>
      }
    >
      <AuthMobileBrand />
      <AuthPageHeader
        title="Create new password"
        description={email ? `Resetting password for ${email}` : "Enter your new password below."}
      />

      <form className="space-y-lg" onSubmit={handleSubmit}>
        {error && (
          <p className="rounded-lg border border-error/30 bg-error-container/20 px-md py-sm font-body-sm text-body-sm text-error" role="alert">
            {error}
          </p>
        )}

        <div className="space-y-xs">
          <label className="font-label-md text-label-md text-on-surface" htmlFor="password">
            New Password
          </label>
          <div className="input-icon-group relative">
            <span className="input-icon material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-outline">
              lock
            </span>
            <input
              autoComplete="new-password"
              className="font-body-md w-full rounded-xl border border-outline-variant bg-surface-container-lowest py-3.5 pl-10 pr-10 text-body-md text-on-surface outline-none transition-all focus:border-secondary focus:ring-2 focus:ring-secondary/30 dark:bg-surface-container dark:border-outline"
              id="password"
              minLength={6}
              name="password"
              placeholder="Min. 6 characters"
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

        <div className="space-y-xs">
          <label className="font-label-md text-label-md text-on-surface" htmlFor="confirm-password">
            Confirm New Password
          </label>
          <div className="input-icon-group relative">
            <span className="input-icon material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-outline">
              lock_reset
            </span>
            <input
              autoComplete="new-password"
              className="font-body-md w-full rounded-xl border border-outline-variant bg-surface-container-lowest py-3.5 pl-10 pr-10 text-body-md text-on-surface outline-none transition-all focus:border-secondary focus:ring-2 focus:ring-secondary/30 dark:bg-surface-container dark:border-outline"
              id="confirm-password"
              minLength={6}
              name="confirm-password"
              placeholder="Re-enter password"
              required
              type={showConfirmPassword ? "text" : "password"}
            />
            <button
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-outline transition-colors hover:text-primary"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">
                {showConfirmPassword ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
        </div>

        <button
          className="font-label-md w-full rounded-xl bg-secondary py-3.5 text-label-md text-white shadow-lg shadow-secondary/20 transition-all hover:bg-on-secondary-fixed-variant active:scale-[0.99] disabled:opacity-70"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="h-5 w-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path
                  className="opacity-75"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  fill="currentColor"
                />
              </svg>
              Resetting...
            </span>
          ) : (
            "Reset password"
          )}
        </button>
      </form>

      <div className="mt-xl text-center">
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Remember your password?{" "}
          <Link
            className="font-label-sm text-label-sm font-semibold text-secondary hover:underline"
            href="/auth/login"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}