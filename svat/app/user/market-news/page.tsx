"use client";

import { useMarketNews } from "@/hooks/useMarketNews";
import EconomicCalendar from "@/components/market-news/EconomicCalendar";

export default function MarketNewsPage() {
  const { events, loading, error, fetchedAt, refresh } = useMarketNews();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-6">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-headline-lg text-headline-lg text-primary">
                  Market news
                </h1>
                <p className="mt-1 max-w-2xl font-body-md text-body-md text-on-surface-variant">
                  Track this week&apos;s macro releases, central bank events, and
                  high-impact data that can move Forex, indices, crypto, and metals.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {fetchedAt && (
                  <span className="flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-label-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px]">
                      schedule
                    </span>
                    Updated{" "}
                    {new Intl.DateTimeFormat("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                      month: "short",
                      day: "numeric",
                    }).format(new Date(fetchedAt))}
                  </span>
                )}
                {refresh && (
                  <button
                    aria-label="Refresh market news"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-secondary hover:text-secondary disabled:opacity-50"
                    disabled={loading}
                    onClick={refresh}
                    title="Refresh market news"
                    type="button"
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] ${
                        loading ? "animate-spin" : ""
                      }`}
                    >
                      refresh
                    </span>
                  </button>
                )}
              </div>
            </div>

            <EconomicCalendar
              error={error}
              events={events}
              loading={loading}
              onRefresh={refresh}
            />
    </div>
  );
}
