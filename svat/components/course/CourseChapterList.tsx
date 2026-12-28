"use client";

import type { Chapter, EpisodeWithStatus } from "@/lib/types";

function EpisodeButton({
  episode,
  isSelected,
  onSelect,
}: {
  episode: EpisodeWithStatus;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  if (episode.status === "locked") {
    return (
      <button
        className="mx-2 flex w-[calc(100%-1rem)] cursor-not-allowed items-start gap-3 rounded-xl px-3 py-2.5 text-left opacity-55"
        disabled
        type="button"
      >
        <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-outline">
          lock
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-label-md text-on-surface-variant">
            {episode.title}
          </span>
          <span className="text-body-sm text-outline">Finish the previous lesson first</span>
        </span>
      </button>
    );
  }

  const completed = episode.status === "completed";

  return (
    <button
      aria-current={isSelected ? "true" : undefined}
      className={`mx-2 flex w-[calc(100%-1rem)] items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
        isSelected
          ? "bg-secondary-container text-on-secondary-container"
          : "hover:bg-surface-container"
      }`}
      onClick={() => onSelect(episode.id)}
      type="button"
    >
      <span className="mt-0.5 shrink-0">
        <span
          className={`material-symbols-outlined text-[20px] ${
            isSelected
              ? "text-secondary"
              : completed
                ? "text-on-tertiary-container"
                : "text-secondary"
          }`}
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          {completed ? "check_circle" : "play_circle"}
        </span>
      </span>
      <span className="flex min-w-0 flex-col">
        <span
          className={`text-label-md ${
            isSelected
              ? "font-semibold text-on-secondary-container"
              : "font-medium text-on-surface"
          }`}
        >
          {episode.title}
        </span>
        <span
          className={`text-body-sm ${
            isSelected ? "text-on-secondary-container/70" : "text-on-surface-variant"
          }`}
        >
          {completed
            ? `Completed${episode.duration ? ` · ${episode.duration}` : ""}`
            : `${isSelected ? "Watching" : "Ready to watch"}${episode.duration ? ` · ${episode.duration}` : ""}`}
        </span>
      </span>
    </button>
  );
}

interface CollapsibleChapterProps {
  chapter: Chapter;
  episodes: EpisodeWithStatus[];
  isExpanded: boolean;
  activeEpisodeId: string | null;
  onToggle: () => void;
  onSelectEpisode: (id: string) => void;
}

export function CollapsibleChapter({
  chapter,
  episodes,
  isExpanded,
  activeEpisodeId,
  onToggle,
  onSelectEpisode,
}: CollapsibleChapterProps) {
  const completedCount = episodes.filter(
    (episode) => episode.status === "completed",
  ).length;
  const progress = episodes.length > 0 ? (completedCount / episodes.length) * 100 : 0;

  return (
    <div className="border-b border-outline-variant last:border-b-0">
      <button
        aria-expanded={isExpanded}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-container"
        onClick={onToggle}
        type="button"
      >
        <span
          className={`material-symbols-outlined text-[20px] text-on-surface-variant transition-transform duration-200 ${
            isExpanded ? "rotate-90" : ""
          }`}
        >
          chevron_right
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-label-md font-semibold text-primary">
            {chapter.title}
          </span>
          <span className="mt-1 flex items-center gap-2">
            <span className="h-1 w-20 overflow-hidden rounded-full bg-surface-container-high">
              <span
                className="block h-full rounded-full bg-secondary"
                style={{ width: `${progress}%` }}
              />
            </span>
            <span className="text-label-sm text-on-surface-variant">
              {completedCount}/{episodes.length} lessons
            </span>
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-surface-container px-2 py-0.5 text-label-sm font-medium text-on-surface-variant">
          {episodes.length}
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-0.5 pb-2">
            {episodes.map((episode) => (
              <EpisodeButton
                key={episode.id}
                episode={episode}
                isSelected={activeEpisodeId === episode.id}
                onSelect={onSelectEpisode}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CourseChapterListProps {
  chapters: Chapter[];
  episodesByChapter: { chapter: Chapter; episodes: EpisodeWithStatus[] }[];
  orphanEpisodes: EpisodeWithStatus[];
  expandedChapterIds: Set<string>;
  activeEpisodeId: string | null;
  onToggleChapter: (chapterId: string) => void;
  onSelectEpisode: (id: string) => void;
}

export default function CourseChapterList({
  episodesByChapter,
  orphanEpisodes,
  expandedChapterIds,
  activeEpisodeId,
  onToggleChapter,
  onSelectEpisode,
}: CourseChapterListProps) {
  return (
    <div className="flex flex-col">
      {episodesByChapter.map(({ chapter, episodes }) => (
        <CollapsibleChapter
          key={chapter.id}
          activeEpisodeId={activeEpisodeId}
          chapter={chapter}
          episodes={episodes}
          isExpanded={expandedChapterIds.has(chapter.id)}
          onSelectEpisode={onSelectEpisode}
          onToggle={() => onToggleChapter(chapter.id)}
        />
      ))}

      {orphanEpisodes.length > 0 && (
        <CollapsibleChapter
          activeEpisodeId={activeEpisodeId}
          chapter={{
            id: "__uncategorized__",
            courseId: orphanEpisodes[0]?.courseId ?? "",
            title: "Other Lessons",
            order: Number.MAX_SAFE_INTEGER,
          }}
          episodes={orphanEpisodes}
          isExpanded={expandedChapterIds.has("__uncategorized__")}
          onSelectEpisode={onSelectEpisode}
          onToggle={() => onToggleChapter("__uncategorized__")}
        />
      )}
    </div>
  );
}
