"use client";

import Link from "next/link";
import ThemeToggle from "@/components/layout/ThemeToggle";

interface AuthSplitLayoutProps {
  aside: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthAsideHero({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="auth-aside-copy space-y-4">
      <AuthBrand />
      <h1 className="font-display-lg text-display-lg leading-tight text-white">
        {title}
      </h1>
      <p className="max-w-md font-body-lg text-body-lg leading-relaxed text-white/60">
        {description}
      </p>
    </div>
  );
}

export function AuthAsideChart() {
  return (
    <div className="w-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex shrink-0 gap-1.5">
          <div className="h-2 w-2 rounded-full bg-white/25" />
          <div className="h-2 w-2 rounded-full bg-white/25" />
          <div className="h-2 w-2 rounded-full bg-white/25" />
        </div>
        <span className="truncate text-label-sm text-white/55">
          EUR/USD · Market overview
        </span>
      </div>

      <div className="relative h-[150px] w-full">
        <svg
          aria-hidden="true"
          className="h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 360 150"
        >
          <defs>
            <linearGradient id="auth-chart-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 118 L30 108 L60 112 L90 92 L120 98 L150 78 L180 84 L210 62 L240 70 L270 46 L300 54 L330 32 L360 38 L360 150 L0 150 Z"
            fill="url(#auth-chart-fill)"
          />
          <path
            d="M0 118 L30 108 L60 112 L90 92 L120 98 L150 78 L180 84 L210 62 L240 70 L270 46 L300 54 L330 32 L360 38"
            fill="none"
            stroke="#5eead4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
          />
          <circle cx="330" cy="32" fill="#5eead4" r="4" />
        </svg>
      </div>

      <div className="mt-3 flex items-center justify-between text-label-sm">
        <span className="text-white/45">Weekly momentum</span>
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
          <span className="material-symbols-outlined text-[16px]">
            trending_up
          </span>
          +2.4%
        </span>
      </div>
    </div>
  );
}

export function AuthAsideFeatures({
  items,
}: {
  items: ReadonlyArray<{ icon: string; title: string; description: string }>;
}) {
  return (
    <div className="grid w-full gap-2.5">
      {items.map((feature) => (
        <div
          key={feature.title}
          className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-teal-200">
            <span className="material-symbols-outlined text-[20px]">
              {feature.icon}
            </span>
          </span>
          <div className="min-w-0">
            <h3 className="text-label-md font-semibold text-white">
              {feature.title}
            </h3>
            <p className="text-body-sm leading-relaxed text-white/55">
              {feature.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AuthAsideFootnote({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-body-sm text-white/40">{children}</p>
  );
}

function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={`flex items-center justify-center rounded-xl bg-secondary text-on-secondary ${
        size === "md" ? "h-11 w-11" : "h-9 w-9 rounded-lg"
      }`}
    >
      <span
        className={`material-symbols-outlined ${
          size === "md" ? "text-[24px]" : "text-[18px]"
        }`}
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        insights
      </span>
    </span>
  );
}

export function AuthBrand() {
  return (
    <div className="mb-2 flex items-center gap-3">
      <BrandMark />
      <div>
        <span className="block font-headline-md text-headline-md font-bold tracking-tight text-white">
          One Traders
        </span>
        <span className="text-label-sm text-white/50">
          Professional Trading Education
        </span>
      </div>
    </div>
  );
}

export function AuthMobileBrand() {
  return (
    <div className="mb-8 flex items-center gap-2.5 lg:hidden">
      <BrandMark size="sm" />
      <span className="font-headline-sm text-headline-sm font-bold tracking-tight text-primary">
        One Traders
      </span>
    </div>
  );
}

export function AuthPageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7">
      <h2 className="font-headline-lg text-headline-lg mb-2 text-primary">
        {title}
      </h2>
      <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {description}
      </p>
    </div>
  );
}

export function AuthInfoBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-xl border border-outline-variant bg-surface-container-low p-3.5">
      <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-secondary">
        info
      </span>
      <p className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
        {children}
      </p>
    </div>
  );
}

export function AuthFooter() {
  return (
    <footer className="mt-8 w-full border-t border-outline-variant pt-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-label-sm text-outline">
          © 2026 One Traders. All rights reserved.
        </p>
        <div className="flex gap-4">
          <Link
            className="text-label-sm text-outline transition-colors hover:text-secondary"
            href="/privacy"
          >
            Privacy
          </Link>
          <Link
            className="text-label-sm text-outline transition-colors hover:text-secondary"
            href="/terms"
          >
            Terms
          </Link>
          <a
            className="text-label-sm text-outline transition-colors hover:text-secondary"
            href="#"
          >
            Support
          </a>
        </div>
      </div>
    </footer>
  );
}

export default function AuthSplitLayout({
  aside,
  children,
  footer,
}: AuthSplitLayoutProps) {
  return (
    <div className="auth-split-container relative bg-surface text-on-surface">
      <div className="absolute right-4 top-4 z-50 md:right-6 md:top-6">
        <ThemeToggle />
      </div>

      <aside className="left-panel">
        <div className="auth-left-gradient" />
        <div
          className="trading-pattern"
          style={{
            backgroundImage: "radial-gradient(#5eead4 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="auth-aside-inner">{aside}</div>
      </aside>

      <main className="right-panel">
        <div className="auth-form-shell w-full max-w-[420px]">
          {children}
          {footer ?? <AuthFooter />}
        </div>
      </main>
    </div>
  );
}
