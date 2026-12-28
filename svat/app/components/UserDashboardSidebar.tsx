"use client";

import Link from "next/link";

interface UserDashboardSidebarProps {
  sidebarCollapsed: boolean;
  curriculumHref: string;
  activeHref: string;
  onToggleCollapse: () => void;
  communityHref?: string;
  overallProgress?: number;
}

export default function UserDashboardSidebar({
  sidebarCollapsed,
  curriculumHref,
  activeHref,
  onToggleCollapse,
  communityHref,
  overallProgress,
}: UserDashboardSidebarProps) {
  const links = [
    { icon: "space_dashboard", label: "Overview", href: "/user" },
    { icon: "newspaper", label: "Market News", href: "/user/market-news" },
    { icon: "menu_book", label: "Curriculum", href: curriculumHref },
    ...(communityHref
      ? [{ icon: "forum", label: "Community", href: communityHref, external: true }]
      : []),
  ];

  const isActive = (href: string) => {
    if (href === "/user") return activeHref === "/user";
    if (href.startsWith("/user/course")) {
      return activeHref.startsWith("/user/course");
    }
    return activeHref === href;
  };

  return (
    <aside
      className={`tm-sidebar dashboard-sidebar hidden flex-col py-4 transition-[width] duration-300 md:flex ${
        sidebarCollapsed ? "w-[84px]" : "w-[272px]"
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-2 px-3">
        {!sidebarCollapsed ? (
          <div className="min-w-0 pl-1">
            <p className="text-label-sm font-semibold uppercase tracking-[0.16em] text-outline">
              Academy
            </p>
            <p className="truncate font-label-md text-label-md font-semibold text-primary">
              Your learning space
            </p>
          </div>
        ) : (
          <span className="sr-only">Academy navigation</span>
        )}
        <button
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-secondary hover:text-secondary"
          onClick={onToggleCollapse}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          type="button"
        >
          <span className="material-symbols-outlined text-[20px]">
            {sidebarCollapsed ? "right_panel_open" : "left_panel_close"}
          </span>
        </button>
      </div>

      <nav aria-label="Dashboard" className="flex-1 space-y-0.5">
        {links.map((link) => {
          const active = !("external" in link && link.external) && isActive(link.href);
          const cls = `tm-sidebar-link flex items-center gap-3 px-3 py-2.5 font-label-md text-label-md transition-colors ${
            sidebarCollapsed ? "justify-center" : ""
          } ${
            active
              ? "bg-secondary-container font-semibold text-on-secondary-container"
              : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
          }`;
          const content = (
            <>
              <span
                className="material-symbols-outlined text-[22px]"
                style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {link.icon}
              </span>
              {!sidebarCollapsed && <span>{link.label}</span>}
              {"external" in link && link.external && !sidebarCollapsed && (
                <span className="material-symbols-outlined ml-auto text-[16px] opacity-60">
                  open_in_new
                </span>
              )}
            </>
          );

          if ("external" in link && link.external) {
            return (
              <a
                key={link.label}
                className={cls}
                href={link.href}
                rel="noreferrer noopener"
                target="_blank"
                title={link.label}
              >
                {content}
              </a>
            );
          }

          return (
            <Link
              key={link.label}
              aria-current={active ? "page" : undefined}
              className={cls}
              href={link.href}
              title={link.label}
            >
              {content}
            </Link>
          );
        })}
      </nav>

      {typeof overallProgress === "number" && !sidebarCollapsed && (
        <div className="mx-3 mt-4 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
          <div className="flex items-center justify-between">
            <span className="text-label-sm font-medium text-on-surface-variant">
              Overall progress
            </span>
            <span className="text-label-sm font-bold tabular-nums text-secondary">
              {overallProgress}%
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container">
            <div
              className="h-full rounded-full bg-secondary transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      )}

      {sidebarCollapsed && typeof overallProgress === "number" && (
        <div
          className="mx-auto mt-4 flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-[11px] font-bold tabular-nums text-secondary"
          title={`Overall progress ${overallProgress}%`}
        >
          {overallProgress}%
        </div>
      )}
    </aside>
  );
}
