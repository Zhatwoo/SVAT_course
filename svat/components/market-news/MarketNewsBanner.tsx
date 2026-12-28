"use client";

import Link from "next/link";
import {
  formatEventClock,
  getBannerEvents,
  getEventKey,
  getEventReleaseStatus,
  getImpactDotClass,
} from "@/lib/market-news/format";
import type { EconomicEvent } from "@/lib/market-news/types";

interface MarketNewsBannerProps {
  events: EconomicEvent[];
  loading?: boolean;
}

function BannerItem({ event }: { event: EconomicEvent }) {
  const status = getEventReleaseStatus(event);

  return (
    <span className="inline-flex shrink-0 items-center gap-2 px-5">
      <span
        className={`h-1.5 w-1.5 rounded-full ${getImpactDotClass(event.impact)}`}
      />
      <span className="text-label-sm font-bold uppercase tracking-wide text-secondary">
        {event.country}
      </span>
      <span className="text-body-sm text-on-surface">{event.title}</span>
      <span className="text-body-sm tabular-nums text-on-surface-variant">
        {formatEventClock(event.date)}
      </span>
      <span
        className={`rounded-full px-2 py-0.5 text-label-sm font-medium ${
          status === "released"
            ? "bg-surface-container text-on-surface-variant"
            : status === "live"
              ? "bg-tertiary-container text-on-tertiary-container"
              : "bg-secondary-container text-on-secondary-container"
        }`}
      >
        {status === "released" ? "Done" : status === "live" ? "Live" : "Soon"}
      </span>
    </span>
  );
}

export default function MarketNewsBanner({
  events,
  loading = false,
}: MarketNewsBannerProps) {
  const bannerEvents = getBannerEvents(events);
  const marqueeEvents =
    bannerEvents.length > 0 ? [...bannerEvents, ...bannerEvents] : [];

  return (
    <section className="market-news-banner overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
      <div className="flex h-11 items-stretch">
        <div className="flex shrink-0 items-center gap-2 border-r border-outline-variant bg-secondary-container px-3 text-on-secondary-container">
          <span className="material-symbols-outlined text-[18px]">campaign</span>
          <span className="hidden text-label-sm font-semibold sm:inline">
            Market news
          </span>
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden">
          {loading ? (
            <div className="flex h-full items-center gap-2 px-4">
              <span className="material-symbols-outlined animate-spin text-[18px] text-secondary">
                sync
              </span>
              <span className="text-body-sm text-on-surface-variant">
                Loading market updates...
              </span>
            </div>
          ) : marqueeEvents.length > 0 ? (
            <div className="market-news-marquee-viewport h-full">
              <div className="market-news-marquee-track flex h-full w-max items-center">
                {marqueeEvents.map((event, index) => (
                  <BannerItem key={getEventKey(event, index)} event={event} />
                ))}
              </div>
            </div>
          ) : (
            <p className="flex h-full items-center px-4 text-body-sm text-on-surface-variant">
              No high-impact events scheduled right now. Check the full calendar
              for this week&apos;s releases.
            </p>
          )}
        </div>

        <Link
          aria-label="View all market news"
          className="flex shrink-0 items-center gap-1 border-l border-outline-variant px-3 text-label-sm font-medium text-secondary hover:bg-surface-container"
          href="/user/market-news"
        >
          <span className="hidden sm:inline">View all</span>
          <span className="material-symbols-outlined text-[18px]">
            arrow_forward
          </span>
        </Link>
      </div>
    </section>
  );
}
