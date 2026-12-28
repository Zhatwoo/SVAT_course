import Link from "next/link";

type DashboardLayout = "admin" | "user-expanded" | "user-collapsed";

interface FooterProps {
  variant?: "default" | "compact";
  dashboardLayout?: DashboardLayout;
}

function footerLayoutClass(dashboardLayout?: DashboardLayout): string {
  if (!dashboardLayout) return "";
  if (dashboardLayout === "admin") return "dashboard-footer dashboard-footer--admin";
  if (dashboardLayout === "user-collapsed") {
    return "dashboard-footer dashboard-footer--collapsed";
  }
  return "dashboard-footer dashboard-footer--expanded";
}

export default function Footer({
  variant = "default",
  dashboardLayout,
}: FooterProps) {
  const layoutClass = footerLayoutClass(dashboardLayout);

  const links = (
    <nav
      aria-label="Footer"
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5"
    >
      <Link
        className="text-label-sm text-on-surface-variant transition-colors hover:text-secondary"
        href="/terms"
      >
        Terms of Service
      </Link>
      <Link
        className="text-label-sm text-on-surface-variant transition-colors hover:text-secondary"
        href="/privacy"
      >
        Privacy Policy
      </Link>
      <span className="text-label-sm text-outline">Risk Disclosure</span>
      <span className="text-label-sm text-outline">Help Center</span>
    </nav>
  );

  if (variant === "compact") {
    return (
      <footer
        className={`border-t border-outline-variant bg-surface-container-lowest ${layoutClass}`}
      >
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center justify-between gap-3 px-4 py-3.5 md:flex-row md:px-6">
          <p className="text-center text-label-sm text-on-surface-variant md:text-left">
            © {new Date().getFullYear()} One Traders Education
          </p>
          {links}
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={`border-t border-outline-variant bg-surface-container-lowest ${layoutClass}`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-6 md:flex-row md:items-center md:justify-between md:gap-6 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              insights
            </span>
          </span>
          <div className="min-w-0">
            <p className="text-label-md font-bold text-primary">One Traders</p>
            <p className="text-body-sm text-on-surface-variant">
              © {new Date().getFullYear()} One Traders Education · Professional
              trading education platform
            </p>
          </div>
        </div>
        {links}
      </div>
    </footer>
  );
}
