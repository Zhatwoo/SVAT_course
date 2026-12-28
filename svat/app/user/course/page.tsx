"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import VideoPlayer from "@/components/VideoPlayer";
import CourseChapterList from "@/components/course/CourseChapterList";
import LessonPath from "@/components/student/LessonPath";
import { useAuth } from "@/contexts/AuthContext";
import { useCourseData } from "@/hooks/useCourseData";
import { getChaptersByCourse } from "@/lib/firestore/courses";
import {
  getFirstIncompleteEpisode,
  markEpisodeComplete,
  updateWatchProgress,
} from "@/lib/firestore/progress";
import { logUserSecurityEvent } from "@/lib/firestore/userSecurityEvents";
import type { Chapter } from "@/lib/types";

export default function CoursePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId") ?? undefined;
  const { user } = useAuth();
  const {
    course,
    episodesWithStatus,
    courses,
    loading,
    error,
    activeCourseId,
  } = useCourseData(courseId);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [expandedChapterIds, setExpandedChapterIds] = useState<Set<string>>(
    new Set(),
  );
  const [activeEpisodeId, setActiveEpisodeId] = useState<string | null>(
    searchParams.get("lesson"),
  );
  const [secureVideo, setSecureVideo] = useState<{ id: string; url: string } | null>(
    null,
  );

  useEffect(() => {
    if (!activeCourseId) {
      setChapters([]);
      return;
    }
    getChaptersByCourse(activeCourseId).then(setChapters);
  }, [activeCourseId]);

  useEffect(() => {
    if (loading || episodesWithStatus.length === 0) return;
    if (activeEpisodeId) {
      const current = episodesWithStatus.find((e) => e.id === activeEpisodeId);
      if (current && current.status !== "locked") return;
    }
    const next = getFirstIncompleteEpisode(episodesWithStatus);
    if (next) setActiveEpisodeId(next.id);
  }, [loading, episodesWithStatus, activeEpisodeId]);

  const activeEpisode = useMemo(
    () => episodesWithStatus.find((e) => e.id === activeEpisodeId) ?? null,
    [episodesWithStatus, activeEpisodeId],
  );

  // Only use the signed URL that belongs to the lesson on screen.
  const secureVideoUrl =
    secureVideo && secureVideo.id === activeEpisode?.id ? secureVideo.url : null;

  useEffect(() => {
    let cancelled = false;

    async function loadSecureUrl() {
      if (!activeEpisode?.secureVideoPath || !user) return;

      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/secure-video-url", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ episodeId: activeEpisode.id }),
        });
        if (!response.ok) return;

        const data = (await response.json()) as { url?: string };
        if (!cancelled && data.url) {
          setSecureVideo({ id: activeEpisode.id, url: data.url });
        }
      } catch {
        // The lesson falls back to its YouTube video, if it has one.
      }
    }

    void loadSecureUrl();
    return () => {
      cancelled = true;
    };
  }, [activeEpisode?.id, activeEpisode?.secureVideoPath, user]);

  const episodesByChapter = useMemo(() => {
    return chapters.map((chapter) => ({
      chapter,
      episodes: episodesWithStatus.filter((e) => e.chapterId === chapter.id),
    }));
  }, [chapters, episodesWithStatus]);

  const orphanEpisodes = useMemo(() => {
    const chapterIds = new Set(chapters.map((chapter) => chapter.id));
    return episodesWithStatus.filter(
      (episode) => !chapterIds.has(episode.chapterId),
    );
  }, [chapters, episodesWithStatus]);

  const chapterIdList = useMemo(
    () => chapters.map((chapter) => chapter.id).join(","),
    [chapters],
  );

  const activeEpisodeChapterKey = useMemo(() => {
    if (!activeEpisodeId) return "";

    const episode = episodesWithStatus.find(
      (item) => item.id === activeEpisodeId,
    );
    if (!episode?.chapterId) return "";

    const chapterIds = new Set(
      chapterIdList.split(",").filter((id) => id.length > 0),
    );

    return chapterIds.has(episode.chapterId)
      ? episode.chapterId
      : "__uncategorized__";
  }, [activeEpisodeId, episodesWithStatus, chapterIdList]);

  const initializedChaptersKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeCourseId) {
      initializedChaptersKeyRef.current = null;
      setExpandedChapterIds(new Set());
      return;
    }

    if (!chapterIdList) return;

    const initKey = `${activeCourseId}:${chapterIdList}`;
    if (initializedChaptersKeyRef.current === initKey) return;

    initializedChaptersKeyRef.current = initKey;
    const firstChapterId = chapterIdList.split(",")[0];
    setExpandedChapterIds(firstChapterId ? new Set([firstChapterId]) : new Set());
  }, [activeCourseId, chapterIdList]);

  useEffect(() => {
    if (!activeEpisodeChapterKey) return;

    setExpandedChapterIds((current) => {
      if (current.has(activeEpisodeChapterKey)) return current;
      const next = new Set(current);
      next.add(activeEpisodeChapterKey);
      return next;
    });
  }, [activeEpisodeChapterKey]);

  const handleToggleChapter = useCallback((chapterId: string) => {
    setExpandedChapterIds((current) => {
      const next = new Set(current);
      if (next.has(chapterId)) {
        next.delete(chapterId);
      } else {
        next.add(chapterId);
      }
      return next;
    });
  }, []);

  const handleComplete = useCallback(async () => {
    if (!user || !activeEpisode || activeEpisode.progress?.completed) return;
    await markEpisodeComplete(user.uid, activeEpisode);
  }, [user, activeEpisode]);

  const handleProgress = useCallback(
    async (percent: number) => {
      if (!user || !activeEpisode) return;
      // Keep the furthest point reached; rewinding must not lower it.
      if (percent <= (activeEpisode.progress?.watchPercent ?? 0)) return;
      await updateWatchProgress(user.uid, activeEpisode, percent);
    },
    [user, activeEpisode],
  );

  const handleSecurityEvent = useCallback(
    async (
      eventType: "screenshot_attempt" | "screen_record_suspected" | "visibility_hidden",
      context?: Record<string, unknown>,
    ) => {
      if (!user || !activeEpisode) return;
      try {
        await logUserSecurityEvent({
          eventType,
          userId: user.uid,
          userEmail: user.email ?? undefined,
          episodeId: activeEpisode.id,
          courseId: activeEpisode.courseId,
          context,
        });
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to log security event:", err);
        }
      }
    },
    [user, activeEpisode],
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="material-symbols-outlined animate-spin text-secondary">
          sync
        </span>
      </div>
    );
  }

  const completedCount = episodesWithStatus.filter(
    (episode) => episode.status === "completed",
  ).length;
  const activeIndex = episodesWithStatus.findIndex((e) => e.id === activeEpisodeId);
  const previousLesson = episodesWithStatus[activeIndex - 1];
  const nextLesson = episodesWithStatus[activeIndex + 1];
  const nextUnlocked = Boolean(nextLesson) && nextLesson.status !== "locked";
  const isComplete = Boolean(activeEpisode?.progress?.completed);
  const watched = Math.floor(activeEpisode?.progress?.watchPercent ?? 0);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-4 md:px-6 md:py-6">
      {courses.length > 1 && (
        <nav aria-label="Your courses" className="custom-scrollbar flex gap-2 overflow-x-auto pb-1">
          {courses.map((item) => (
            <Link
              aria-current={item.id === activeCourseId ? "page" : undefined}
              className={`shrink-0 rounded-full border px-4 py-2 text-label-md ${
                item.id === activeCourseId
                  ? "border-secondary bg-secondary text-on-secondary"
                  : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-secondary"
              }`}
              href={`/user/course?courseId=${item.id}`}
              key={item.id}
              onClick={() => setActiveEpisodeId(null)}
            >
              {item.title}
            </Link>
          ))}
        </nav>
      )}

      {error && (
        <div
          className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-on-error-container"
          role="alert"
        >
          <p className="font-body-sm text-body-sm">{error}</p>
        </div>
      )}

      {activeEpisode ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-4">
            <div className="tv-video-frame relative aspect-video overflow-hidden">
              <VideoPlayer
                key={`${activeEpisode.id}:${secureVideoUrl ? "secure" : "youtube"}`}
                lockSeek={!isComplete}
                onComplete={handleComplete}
                onProgress={handleProgress}
                onSecurityEvent={handleSecurityEvent}
                secureUrl={secureVideoUrl ?? undefined}
                videoId={secureVideoUrl ? undefined : activeEpisode.youtubeVideoId}
                watchedPercent={watched}
                watermarkText="ONETRADERS"
              />
            </div>

            <div className="tv-panel p-5">
              <p className="text-body-sm text-on-surface-variant">
                Lesson {activeIndex + 1} of {episodesWithStatus.length}
                {activeEpisode.duration ? `, ${activeEpisode.duration}` : ""}
              </p>
              <h1 className="font-headline-md text-headline-md text-primary">
                {activeEpisode.title}
              </h1>

              <div aria-live="polite" className="mt-4">
                <div className="relative h-2 overflow-hidden rounded-full bg-surface-container-high">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isComplete ? "bg-secondary" : "bg-amber-500"
                    }`}
                    style={{ width: `${isComplete ? 100 : watched}%` }}
                  />
                  {!isComplete && (
                    <span className="absolute inset-y-0 left-[90%] w-0.5 bg-on-surface-variant" />
                  )}
                </div>
                <p className="mt-2 text-body-sm text-on-surface-variant">
                  {isComplete
                    ? "Lesson done."
                    : `${watched}% watched. Reach 90% to finish this lesson. Skipping ahead is off until then.`}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap justify-between gap-2">
                <button
                  className="inline-flex items-center gap-1 rounded-xl border border-outline-variant px-4 py-2.5 text-label-md text-on-surface hover:border-secondary disabled:invisible"
                  disabled={!previousLesson}
                  onClick={() => setActiveEpisodeId(previousLesson.id)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[20px]">chevron_left</span>
                  Previous
                </button>
                {nextLesson ? (
                  <button
                    className="inline-flex items-center gap-2 rounded-xl bg-secondary px-5 py-2.5 text-label-md text-on-secondary hover:opacity-90 disabled:cursor-not-allowed disabled:bg-surface-container-high disabled:text-outline"
                    disabled={!nextUnlocked}
                    onClick={() => setActiveEpisodeId(nextLesson.id)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {nextUnlocked ? "play_arrow" : "lock"}
                    </span>
                    Next lesson
                  </button>
                ) : (
                  <button
                    className="inline-flex items-center gap-2 rounded-xl bg-secondary px-5 py-2.5 text-label-md text-on-secondary hover:opacity-90"
                    onClick={() => router.push("/user")}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[20px]">home</span>
                    Back to home
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="tv-panel custom-scrollbar overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            <div className="border-b border-outline-variant p-4">
              <h2 className="font-headline-sm text-headline-sm text-primary">
                {course?.title ?? "Course"}
              </h2>
              <p className="mb-3 text-body-sm text-on-surface-variant">
                {completedCount} of {episodesWithStatus.length} lessons done
              </p>
              <LessonPath
                currentId={activeEpisodeId}
                lessons={episodesWithStatus}
                onSelect={setActiveEpisodeId}
              />
            </div>
            <CourseChapterList
              activeEpisodeId={activeEpisodeId}
              chapters={chapters}
              episodesByChapter={episodesByChapter}
              expandedChapterIds={expandedChapterIds}
              onSelectEpisode={setActiveEpisodeId}
              onToggleChapter={handleToggleChapter}
              orphanEpisodes={orphanEpisodes}
            />
          </aside>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <span className="material-symbols-outlined mb-3 text-[56px] text-outline">
            school
          </span>
          <h1 className="mb-1 font-headline-md text-headline-md text-primary">
            {course ? "No lessons in this course yet" : "No courses available"}
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {course
              ? "The admin has not published any lessons for this course yet."
              : "The admin has not created any courses yet."}
          </p>
          <Link
            className="mt-4 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-label-md text-secondary hover:border-secondary"
            href="/user"
          >
            Back to home
          </Link>
        </div>
      )}
    </div>
  );
}
