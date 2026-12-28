"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const ADMIN_NAV_LINKS = [
  { label: "Curriculum", href: "/admin", icon: "quiz" },
  { label: "Generate Codes", href: "/admin/codes", icon: "vpn_key" },
  { label: "Users & Leaks", href: "/admin/users", icon: "manage_accounts" },
  { label: "Register Admin", href: "/admin/register", icon: "admin_panel_settings" },
] as const;

const LINKS = ADMIN_NAV_LINKS;

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="tm-sidebar dashboard-sidebar hidden w-[272px] flex-col py-4 md:flex">
      <div className="mb-3 px-5">
        <p className="text-label-sm font-semibold uppercase tracking-[0.16em] text-outline">
          Admin
        </p>
        <p className="text-label-md font-semibold text-primary">Workspace</p>
      </div>

      <nav aria-label="Admin" className="flex-1 space-y-0.5">
        {LINKS.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/admin" && pathname.startsWith(`${link.href}/`));
          return (
            <Link
              key={link.href}
              aria-current={active ? "page" : undefined}
              className={`tm-sidebar-link flex items-center gap-3 px-3 py-2.5 text-label-md transition-colors ${
                active
                  ? "bg-secondary-container font-semibold text-on-secondary-container"
                  : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
              href={link.href}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {link.icon}
              </span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-3 mt-4 rounded-2xl border border-outline-variant bg-surface-container-lowest p-3.5">
        <p className="text-label-sm font-semibold text-on-surface">One Traders</p>
        <p className="mt-0.5 text-label-sm text-on-surface-variant">
          Administrator access
        </p>
      </div>
    </aside>
  );
}
