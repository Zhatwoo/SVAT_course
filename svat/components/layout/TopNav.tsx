"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";

interface NavLink {
  label: string;
  href: string;
  active?: boolean;
  icon?: string;
}

interface TopNavProps {
  links?: NavLink[];
  showNavLinks?: boolean;
  showProgress?: boolean;
  progressPercent?: number;
  showThemeToggle?: boolean;
  profileName?: string;
  profileImage?: string;
  /** Links shown in the mobile drawer. Falls back to `links` when omitted. */
  mobileNavLinks?: NavLink[];
  /** Align the header with a 1200px page column. */
  contained?: boolean;
}

const DEFAULT_LINKS: NavLink[] = [
  { label: "Dashboard", href: "/user", icon: "dashboard" },
  { label: "Courses", href: "/user/course", icon: "menu_book" },
  { label: "Market News", href: "/user/market-news", icon: "newspaper" },
  { label: "Community", href: "#", icon: "forum" },
];

export default function TopNav({
  links = DEFAULT_LINKS,
  showNavLinks = true,
  showProgress = false,
  progressPercent = 0,
  showThemeToggle = true,
  profileName,
  profileImage,
  mobileNavLinks,
  contained = false,
}: TopNavProps) {
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = profileName ?? profile?.displayName ?? "Student";
  const isExternalLink = (href: string) => /^https?:\/\//i.test(href);

  const drawerLinks = mobileNavLinks ?? (showNavLinks ? links : []);

  // Close the mobile drawer when the viewport grows past the breakpoint.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Close the mobile drawer with Escape and prevent body scroll while open.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    const isAdmin = profile?.role === "admin";
    await signOut();
    router.push(isAdmin ? "/admin/login" : "/auth/login");
  };

  const renderLink = (link: NavLink, onClick?: () => void, mobile = false) => {
    const baseClass = mobile
      ? `flex items-center gap-3 rounded-xl px-3.5 py-3 font-label-md text-label-md transition-colors ${
          link.active
            ? "bg-secondary-container text-on-secondary-container"
            : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        }`
      : `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 lg:px-3.5 font-label-md text-label-md transition-colors ${
          link.active
            ? "bg-secondary-container text-on-secondary-container"
            : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
        }`;

    const inner = (
      <>
        {mobile && (
          <span className="material-symbols-outlined text-[20px]">
            {link.icon ?? "chevron_right"}
          </span>
        )}
        {link.label}
      </>
    );

    if (link.href === "#" || isExternalLink(link.href)) {
      return (
        <a
          key={link.label}
          aria-current={link.active ? "page" : undefined}
          className={baseClass}
          href={link.href}
          onClick={onClick}
          rel={isExternalLink(link.href) ? "noreferrer noopener" : undefined}
          target={isExternalLink(link.href) ? "_blank" : undefined}
        >
          {inner}
        </a>
      );
    }

    return (
      <Link
        key={link.label}
        aria-current={link.active ? "page" : undefined}
        className={baseClass}
        href={link.href}
        onClick={onClick}
      >
        {inner}
      </Link>
    );
  };

  return (
    <>
      <header className="tm-topnav sticky top-0 z-50 h-16 w-full">
        <div
          className={`flex h-full items-center justify-between gap-sm px-4 ${
            contained ? "mx-auto max-w-[1200px] md:px-6" : "sm:px-6"
          }`}
        >
        <div className="flex min-w-0 items-center gap-2 lg:gap-4">
          {drawerLinks.length > 0 && (
            <button
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-on-surface-variant hover:bg-surface-container md:hidden"
              onClick={() => setMenuOpen(true)}
              type="button"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
          )}
          <Link
            className="flex shrink-0 items-center gap-2.5"
            href={profile?.role === "admin" ? "/admin" : "/user"}
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-on-secondary"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                insights
              </span>
            </span>
            <span className="truncate font-headline-sm text-headline-sm font-bold tracking-tight text-primary">
              One Traders
            </span>
          </Link>
          {showNavLinks && (
            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 md:flex lg:ml-2"
            >
              {links.map((link) => renderLink(link))}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {showProgress && (
            <div
              className="mr-1 hidden items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low py-1 pl-3 pr-1.5 lg:flex"
              title={`Course progress ${progressPercent}%`}
            >
              <span className="text-label-sm text-on-surface-variant">
                Progress
              </span>
              <span className="relative h-1.5 w-20 overflow-hidden rounded-full bg-surface-container-high">
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-secondary"
                  style={{ width: `${progressPercent}%` }}
                />
              </span>
              <span className="rounded-full bg-surface-container px-2 py-0.5 text-label-sm font-semibold tabular-nums text-on-surface">
                {progressPercent}%
              </span>
            </div>
          )}

          {showThemeToggle && <ThemeToggle />}

          <div className="flex items-center gap-2 border-l border-outline-variant pl-2 sm:pl-3">
            {profileImage ? (
              <img
                alt={displayName}
                className="h-8 w-8 rounded-full border border-outline-variant object-cover"
                src={profileImage}
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-container text-xs font-bold text-on-secondary-container">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="hidden max-w-[140px] truncate font-label-md text-label-md text-on-surface lg:block">
              {displayName}
            </span>
            <button
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-on-surface-variant hover:bg-surface-container hover:text-error"
              onClick={handleSignOut}
              title="Sign out"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>
        </div>
      </header>

      {/* Mobile navigation drawer (rendered outside the header so the
          header's backdrop-filter does not clip the fixed overlay) */}
      {menuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            aria-label="Close menu"
            className="absolute inset-0 h-full w-full cursor-default bg-black/45"
            onClick={() => setMenuOpen(false)}
            type="button"
          />
          <div className="absolute left-0 top-0 flex h-full w-[84%] max-w-[320px] flex-col bg-surface-container-lowest shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-outline-variant px-4">
              <span className="flex items-center gap-2.5 font-headline-sm text-headline-sm font-bold text-primary">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-on-secondary"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    insights
                  </span>
                </span>
                One Traders
              </span>
              <button
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-on-surface-variant hover:bg-surface-container"
                onClick={() => setMenuOpen(false)}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <nav aria-label="Mobile" className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
              {drawerLinks.map((link) =>
                renderLink(link, () => setMenuOpen(false), true),
              )}
            </nav>
            <div className="flex items-center gap-3 border-t border-outline-variant p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container text-sm font-bold text-on-secondary-container">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-label-md text-label-md text-on-surface">
                  {displayName}
                </p>
                <p className="text-label-sm text-on-surface-variant">Signed in</p>
              </div>
              <button
                className="flex items-center gap-1.5 rounded-xl border border-outline-variant px-3 py-2 text-label-sm font-medium text-on-surface-variant hover:border-error hover:text-error"
                onClick={handleSignOut}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
