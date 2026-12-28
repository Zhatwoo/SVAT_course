"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Footer from "@/components/layout/Footer";
import TopNav from "@/components/layout/TopNav";
import { getPlatformSettings } from "@/lib/firestore/platform";

/** One navigation for every student page: top tabs on desktop, bottom tabs on phones. */
export default function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [communityUrl, setCommunityUrl] = useState("");

  useEffect(() => {
    getPlatformSettings()
      .then((settings) => setCommunityUrl(settings.communityDiscordUrl ?? ""))
      .catch(() => setCommunityUrl(""));
  }, []);

  const tabs = [
    { label: "Home", href: "/user", icon: "home", active: pathname === "/user" },
    {
      label: "Lessons",
      href: "/user/course",
      icon: "school",
      active: pathname.startsWith("/user/course"),
    },
    {
      label: "Market news",
      href: "/user/market-news",
      icon: "newspaper",
      active: pathname.startsWith("/user/market-news"),
    },
    ...(communityUrl
      ? [{ label: "Community", href: communityUrl, icon: "forum", active: false }]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 text-foreground md:pb-0">
      <TopNav contained links={tabs} mobileNavLinks={[]} />
      <main className="flex-1">{children}</main>
      <Footer variant="compact" />

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-outline-variant bg-surface-container-lowest md:hidden"
      >
        {tabs.map((tab) => {
          const external = /^https?:\/\//i.test(tab.href);
          return (
            <Link
              aria-current={tab.active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-label-sm ${
                tab.active ? "text-secondary" : "text-on-surface-variant"
              }`}
              href={tab.href}
              key={tab.label}
              rel={external ? "noreferrer noopener" : undefined}
              target={external ? "_blank" : undefined}
            >
              <span
                className={`material-symbols-outlined rounded-full px-4 text-[22px] ${
                  tab.active ? "bg-secondary-container text-on-secondary-container" : ""
                }`}
                style={{ fontVariationSettings: tab.active ? "'FILL' 1" : "'FILL' 0" }}
              >
                {tab.icon}
              </span>
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
