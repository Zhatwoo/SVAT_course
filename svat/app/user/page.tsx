"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import MarketNewsBanner from "@/components/market-news/MarketNewsBanner";
import LessonPath from "@/components/student/LessonPath";
import { useMarketNews } from "@/hooks/useMarketNews";
import { getCategoryIcon, useDashboardCourses } from "@/hooks/useDashboardCourses";
import { getFirstIncompleteEpisode } from "@/lib/firestore/progress";

type TradingViewConfig = Record<string, unknown>;

function TradingViewWidget({
  scriptSrc,
  config,
  className,
}: {
  scriptSrc: string;
  config: TradingViewConfig;
  className?: string;
}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!container) return;

    container.innerHTML = "";
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src = scriptSrc;
    script.async = true;
    script.innerHTML = JSON.stringify(config);
    container.appendChild(script);

    return () => {
      container.innerHTML = "";
    };
  }, [container, config, scriptSrc]);

  return <div ref={setContainer} className={className} />;
}

const TICKER_SYMBOLS = [
  { proName: "FOREXCOM:SPXUSD", title: "S&P 500" },
  { proName: "OANDA:NAS100USD", title: "Nasdaq 100" },
  { proName: "FX:EURUSD", title: "EUR/USD" },
  { proName: "BITSTAMP:BTCUSD", title: "BTC/USD" },
  { proName: "BITSTAMP:ETHUSD", title: "ETH/USD" },
  { proName: "TVC:GOLD", title: "Gold" },
];

export default function UserDashboardPage() {
  const router = useRouter();
  const { profile, user } = useAuth();
  const { isDark } = useTheme();
  const [chartOpen, setChartOpen] = useState(false);
  const {
    coursesWithProgress,
    continueCourse,
    completedLessons,
    episodes,
    loading,
    error,
  } = useDashboardCourses();
  const { events: marketNewsEvents, loading: marketNewsLoading } = useMarketNews();

  const tvTheme = isDark ? "dark" : "light";
  // Memoised so the widgets are not re-injected on every render.
  const tickerConfig = useMemo(
    () => ({
      symbols: TICKER_SYMBOLS,
      showSymbolLogo: true,
      isTransparent: false,
      displayMode: "adaptive",
      colorTheme: tvTheme,
      theme: tvTheme,
      backgroundColor: tvTheme === "dark" ? "#0d131c" : "#ffffff",
      locale: "en",
    }),
    [tvTheme],
  );
  const chartConfig = useMemo(
    () => ({
      autosize: true,
      symbol: "OANDA:XAUUSD",
      interval: "60",
      timezone: "Etc/UTC",
      theme: tvTheme,
      style: "1",
      locale: "en",
      enable_publishing: false,
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: false,
      withdateranges: true,
      allow_symbol_change: true,
      calendar: false,
      support_host: "https://www.tradingview.com",
    }),
    [tvTheme],
  );

  const firstName = profile?.displayName?.split(" ")[0] ?? "Student";
  const totalLessons = coursesWithProgress.reduce((n, c) => n + c.totalEpisodes, 0);
  const doneLessons = coursesWithProgress.reduce((n, c) => n + c.completedEpisodes, 0);

  const nextLesson = continueCourse
    ? getFirstIncompleteEpisode(continueCourse.lessons)
    : null;
  const courseDone = continueCourse?.progressPercent === 100;
  const lessonHref = (courseHref: string, lessonId: string) =>
    `${courseHref}&lesson=${lessonId}`;

  const recent = completedLessons
    .flatMap((entry) => {
      const episode = episodes.find((e) => e.id === entry.episodeId);
      const course = coursesWithProgress.find((c) => c.id === entry.courseId);
      return episode && course ? [{ episode, course }] : [];
    })
    .slice(0, 5);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="material-symbols-outlined animate-spin text-secondary">
          sync
        </span>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-8 px-4 py-6 md:px-6 md:py-8">
      {error && (
        <div
          className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-on-error-container"
          role="alert"
        >
          <p className="font-body-sm text-body-sm">{error}</p>
        </div>
      )}

      <header>
        <h1 className="font-headline-lg text-headline-lg text-primary">
          Hi, {firstName}
        </h1>
        {totalLessons > 0 && (
          <p className="mt-1 text-body-md text-on-surface-variant">
            {doneLessons} of {totalLessons} lessons done.
          </p>
        )}
      </header>

      {continueCourse && nextLesson && (
        <section className="tv-panel-dark p-5 text-white md:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <p className="text-body-sm text-white/70">{continueCourse.title}</p>
              <h2 className="mt-1 text-balance font-headline-lg text-headline-md text-white md:text-headline-lg">
                {courseDone ? "Course complete" : nextLesson.title}
              </h2>
            </div>
            <Link
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-secondary px-6 py-3.5 font-label-md text-label-md text-on-secondary hover:opacity-90 active:scale-[0.98]"
              href={lessonHref(continueCourse.courseHref, nextLesson.id)}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                play_circle
              </span>
              {courseDone
                ? "Watch again"
                : (nextLesson.progress?.watchPercent ?? 0) > 0
                  ? "Resume lesson"
                  : "Start lesson"}
            </Link>
          </div>
          <div className="mt-6">
            <LessonPath
              currentId={nextLesson.id}
              lessons={continueCourse.lessons}
              onSelect={(id) => router.push(lessonHref(continueCourse.courseHref, id))}
            />
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-headline-sm text-headline-sm text-primary">
          Your courses
        </h2>
        {coursesWithProgress.length === 0 ? (
          <div className="card-flat p-10 text-center">
            <span className="material-symbols-outlined mb-3 text-[44px] text-outline">
              school
            </span>
            <p className="text-body-md text-on-surface-variant">
              No courses yet. Wait for the admin to publish content.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {coursesWithProgress.map((course) => (
              <li className="min-w-0" key={course.id}>
                <Link
                  className="card-flat card-flat-interactive group flex h-full items-center gap-3 p-3 sm:gap-4"
                  href={course.courseHref}
                >
                  <span className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-container-high sm:h-20 sm:w-32">
                    {course.displayThumbnail ? (
                      <img
                        alt=""
                        className="h-full w-full object-cover"
                        src={course.displayThumbnail}
                      />
                    ) : (
                      <span className="material-symbols-outlined text-[32px] text-secondary">
                        {getCategoryIcon(course.category)}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-headline-sm text-body-md font-semibold text-primary sm:text-headline-sm">
                      {course.title}
                    </span>
                    <span className="block text-body-sm text-on-surface-variant">
                      <span className="capitalize">{course.category}</span>,{" "}
                      {course.completedEpisodes} of {course.totalEpisodes} lessons
                    </span>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                      <span
                        className="block h-full rounded-full bg-secondary"
                        style={{ width: `${course.progressPercent}%` }}
                      />
                    </span>
                  </span>
                  <span className="material-symbols-outlined shrink-0 text-outline transition-transform group-hover:translate-x-1 group-hover:text-secondary">
                    chevron_right
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recent.length > 0 && (
        <section>
          <h2 className="mb-3 font-headline-sm text-headline-sm text-primary">
            Watch again
          </h2>
          <ul className="card-flat divide-y divide-outline-variant overflow-hidden">
            {recent.map(({ episode, course }) => (
              <li key={episode.id}>
                <Link
                  className="flex items-center gap-3 px-4 py-3 hover:bg-surface-container-low"
                  href={lessonHref(course.courseHref, episode.id)}
                >
                  <span className="material-symbols-outlined shrink-0 text-[20px] text-secondary">
                    replay
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-body-md text-on-surface">
                      {episode.title}
                    </span>
                    <span className="block truncate text-label-sm text-on-surface-variant">
                      {course.title}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-headline-sm text-headline-sm text-primary">Markets</h2>
        <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
          <TradingViewWidget
            className="h-[72px] w-full overflow-hidden xl:h-[46px]"
            config={tickerConfig}
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js"
          />
        </div>
        <MarketNewsBanner events={marketNewsEvents} loading={marketNewsLoading} />
        {/* Market chart (lazy-loaded to keep the dashboard light) */}
        <section className="tv-panel overflow-hidden">
          <button
            aria-controls="market-chart-panel"
            aria-expanded={chartOpen}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface-container-low"
            onClick={() => setChartOpen((open) => !open)}
            type="button"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-[20px]">
                  candlestick_chart
                </span>
              </span>
              <span className="min-w-0">
                <span className="block font-headline-sm text-headline-sm text-primary">
                  Market chart
                </span>
                <span className="block text-body-sm text-on-surface-variant">
                  Live TradingView chart for Forex, Crypto, Indices, and Gold.
                </span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-label-sm font-medium text-secondary">
              {chartOpen ? "Hide" : "Show"}
              <span
                className={`material-symbols-outlined text-[20px] transition-transform ${
                  chartOpen ? "rotate-180" : ""
                }`}
              >
                expand_more
              </span>
            </span>
          </button>

          {chartOpen && (
            <div
              className="border-t border-outline-variant p-4"
              id="market-chart-panel"
            >
              <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
                <TradingViewWidget
                  className="h-[560px] w-full"
                  config={chartConfig}
                  scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js"
                />
              </div>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}
