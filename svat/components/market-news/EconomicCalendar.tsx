"use client";

import EventStatusBadge from "@/components/market-news/EventStatusBadge";
import { useMemo, useState } from "react";
import {
  formatEventClock,
  getEventKey,
  getEventReleaseStatus,
  getEventStatusLabel,
  getImpactStyles,
  groupEventsByDate,
} from "@/lib/market-news/format";
import type { EconomicEvent, EventReleaseStatus, ImpactLevel } from "@/lib/market-news/types";

const IMPACT_FILTERS: Array<ImpactLevel | "All"> = [
  "All",
  "High",
  "Medium",
  "Low",
  "Holiday",
];

const CURRENCY_FILTERS = [
  "All",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "NZD",
  "CNY",
] as const;

const STATUS_FILTERS: Array<EventReleaseStatus | "All"> = [
  "All",
  "upcoming",
  "live",
  "released",
];

interface EconomicCalendarProps {
  events: EconomicEvent[];
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={`rounded-full px-3 py-1.5 text-label-sm font-medium transition-colors ${
        active
          ? "bg-secondary text-on-secondary"
          : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
      }`}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

export default function EconomicCalendar({
  events,
  loading = false,
  error = null,
  onRefresh,
}: EconomicCalendarProps) {
  const [impactFilter, setImpactFilter] = useState<ImpactLevel | "All">("All");
  const [currencyFilter, setCurrencyFilter] =
    useState<(typeof CURRENCY_FILTERS)[number]>("All");
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_FILTERS)[number]>("All");

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesImpact =
        impactFilter === "All" || event.impact === impactFilter;
      const matchesCurrency =
        currencyFilter === "All" || event.country === currencyFilter;
      const matchesStatus =
        statusFilter === "All" ||
        getEventReleaseStatus(event) === statusFilter;
      return matchesImpact && matchesCurrency && matchesStatus;
    });
  }, [currencyFilter, events, impactFilter, statusFilter]);

  const groupedEvents = useMemo(
    () => groupEventsByDate(filteredEvents),
    [filteredEvents],
  );

  const hasActiveFilters =
    impactFilter !== "All" || currencyFilter !== "All" || statusFilter !== "All";

  const resetFilters = () => {
    setImpactFilter("All");
    setCurrencyFilter("All");
    setStatusFilter("All");
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="card-flat p-5">
          <div className="h-5 w-40 animate-pulse rounded bg-surface-container" />
          <div className="mt-4 flex gap-2">
            <div className="h-8 w-16 animate-pulse rounded-full bg-surface-container" />
            <div className="h-8 w-16 animate-pulse rounded-full bg-surface-container" />
            <div className="h-8 w-16 animate-pulse rounded-full bg-surface-container" />
          </div>
        </div>
        <div className="card-flat flex items-center justify-center gap-3 p-10">
          <span className="material-symbols-outlined animate-spin text-secondary">
            sync
          </span>
          <span className="font-body-md text-body-md text-on-surface-variant">
            Loading economic calendar...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card-flat border-error/30 bg-error-container p-6 text-on-error-container">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined shrink-0">error</span>
          <div>
            <p className="font-label-md text-label-md font-semibold">
              Could not load market news
            </p>
            <p className="mt-1 font-body-sm text-body-sm">{error}</p>
            {onRefresh && (
              <button
                className="mt-3 rounded-lg bg-on-error-container px-3.5 py-2 text-label-sm font-medium text-error-container hover:opacity-90"
                onClick={onRefresh}
                type="button"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <div className="card-flat p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-primary">
              Economic calendar
            </h2>
            <p className="mt-1 max-w-xl text-body-sm text-on-surface-variant">
              Filter releases by impact, status, or currency.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-surface-container px-3 py-1 text-label-sm font-medium text-on-surface-variant">
              {filteredEvents.length} event{filteredEvents.length === 1 ? "" : "s"}
            </span>
            {hasActiveFilters && (
              <button
                className="rounded-full px-3 py-1 text-label-sm font-medium text-secondary hover:bg-secondary-container"
                onClick={resetFilters}
                type="button"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3 border-t border-outline-variant pt-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="w-16 shrink-0 text-label-sm font-semibold text-on-surface-variant">
              Impact
            </span>
            <div className="flex flex-wrap gap-1.5">
              {IMPACT_FILTERS.map((impact) => (
                <FilterChip
                  key={impact}
                  active={impactFilter === impact}
                  onClick={() => setImpactFilter(impact)}
                >
                  {impact}
                </FilterChip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="w-16 shrink-0 text-label-sm font-semibold text-on-surface-variant">
              Status
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_FILTERS.map((status) => (
                <FilterChip
                  key={status}
                  active={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "All" ? "All" : getEventStatusLabel(status)}
                </FilterChip>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="w-16 shrink-0 text-label-sm font-semibold text-on-surface-variant">
              Currency
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CURRENCY_FILTERS.map((currency) => (
                <FilterChip
                  key={currency}
                  active={currencyFilter === currency}
                  onClick={() => setCurrencyFilter(currency)}
                >
                  {currency}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
      </div>

      {groupedEvents.length === 0 ? (
        <div className="card-flat p-10 text-center">
          <span className="material-symbols-outlined mb-2 text-[40px] text-outline">
            event_busy
          </span>
          <p className="font-body-md text-body-md text-on-surface-variant">
            No events match your filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedEvents.map((group) => (
            <section key={group.dateKey} className="card-flat overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-low px-5 py-3">
                <h3 className="font-label-md text-label-md font-semibold text-primary">
                  {group.label}
                </h3>
                <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-label-sm text-on-surface-variant">
                  {group.events.length} event{group.events.length === 1 ? "" : "s"}
                </span>
              </div>

              {/* Below lg the table does not fit, so each event is stacked instead. */}
              <ul className="divide-y divide-outline-variant lg:hidden">
                {group.events.map((event, index) => (
                  <li
                    className={`px-4 py-3 ${
                      getEventReleaseStatus(event) === "released" ? "opacity-70" : ""
                    }`}
                    key={getEventKey(event, index)}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <EventStatusBadge event={event} />
                      <span className="text-body-sm tabular-nums text-on-surface-variant">
                        {formatEventClock(event.date)}
                      </span>
                      <span className="rounded-md bg-surface-container px-2 py-0.5 text-label-sm font-bold text-on-surface">
                        {event.country}
                      </span>
                      <span
                        className={`ml-auto rounded-full px-2.5 py-0.5 text-label-sm font-semibold ${getImpactStyles(
                          event.impact,
                        )}`}
                      >
                        {event.impact}
                      </span>
                    </div>
                    <p className="mt-2 text-body-md font-medium text-on-surface">
                      {event.title}
                    </p>
                    <p className="mt-0.5 text-body-sm tabular-nums text-on-surface-variant">
                      Forecast {event.forecast || "—"}, previous {event.previous || "—"}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="hidden w-full overflow-x-auto lg:block">
                <table className="w-full min-w-[900px] table-fixed text-left">
                  <thead className="border-b border-outline-variant">
                    <tr>
                      {[
                        "Status",
                        "Time",
                        "Currency",
                        "Impact",
                        "Event",
                        "Forecast",
                        "Previous",
                      ].map((heading, index) => (
                        <th
                          key={heading}
                          className={`px-5 py-3 text-label-sm font-semibold text-on-surface-variant ${
                            ["w-44", "w-28", "w-28", "w-28", "", "w-28", "w-28"][index]
                          }`}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {group.events.map((event, index) => {
                      const status = getEventReleaseStatus(event);

                      return (
                        <tr
                          key={getEventKey(event, index)}
                          className={`transition-colors hover:bg-surface-container-low ${
                            status === "released" ? "opacity-70" : ""
                          }`}
                        >
                          <td className="whitespace-nowrap px-5 py-3">
                            <EventStatusBadge event={event} />
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-body-sm tabular-nums text-on-surface-variant">
                            {formatEventClock(event.date)}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center rounded-md bg-surface-container px-2 py-0.5 text-label-md font-bold text-on-surface">
                              {event.country}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-label-sm font-semibold ${getImpactStyles(
                                event.impact,
                              )}`}
                            >
                              {event.impact}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-body-md font-medium text-on-surface">
                            {event.title}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-body-sm tabular-nums text-on-surface-variant">
                            {event.forecast || "—"}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-body-sm tabular-nums text-on-surface-variant">
                            {event.previous || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
