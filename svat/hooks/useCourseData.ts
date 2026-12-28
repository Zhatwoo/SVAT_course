"use client";

import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { useAuth } from "@/contexts/AuthContext";
import {
  computeEpisodeStatuses,
  getCourseProgressPercent,
  subscribeUserProgress,
} from "@/lib/firestore/progress";
import { getEpisodesByCourse } from "@/lib/firestore/episodes";
import {
  canUserViewCourse,
  getCourseById,
  getVisibleCourses,
} from "@/lib/firestore/courses";
import type { Course, Episode, UserProgress } from "@/lib/types";

export function useCourseData(courseId?: string) {
  const { user, profile, loading: authLoading } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [progress, setProgress] = useState<UserProgress[]>([]);
  const [progressReady, setProgressReady] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(
    courseId ?? null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Role decides which courses are readable, so wait for the profile.
    if (authLoading) return;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const isAdmin = profile?.role === "admin";
        const viewerEmail = user?.email ?? profile?.email;
        let targetCourseId = courseId ?? null;

        const visible = await getVisibleCourses({
          email: viewerEmail,
          isAdmin,
        });
        const published = visible.filter((c) => c.isPublished);
        setCourses(published);
        targetCourseId ??= published[0]?.id ?? null;

        setActiveCourseId(targetCourseId);

        if (!targetCourseId) {
          setCourse(null);
          setEpisodes([]);
          return;
        }

        const [courseData, eps] = await Promise.all([
          getCourseById(targetCourseId),
          getEpisodesByCourse(targetCourseId),
        ]);

        if (
          courseData &&
          !canUserViewCourse(courseData, viewerEmail, isAdmin)
        ) {
          setCourse(null);
          setEpisodes([]);
          setError("Wala kang access sa course na ito.");
          return;
        }

        setCourse(courseData);
        setEpisodes(eps);
      } catch (err) {
        if (err instanceof FirebaseError && err.code === "permission-denied") {
          setError("Wala kang access sa course na ito.");
        } else {
          setError("Failed to load course. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [courseId, authLoading, user?.email, profile?.email, profile?.role]);

  useEffect(() => {
    if (!user) {
      setProgress([]);
      return;
    }
    return subscribeUserProgress(
      user.uid,
      (list) => {
        setProgress(list);
        setProgressReady(true);
      },
      () => setProgressReady(true),
    );
  }, [user]);

  const episodesWithStatus = computeEpisodeStatuses(episodes, progress);
  const episodeIds = new Set(episodes.map((episode) => episode.id));
  const courseProgress = progress.filter((entry) => episodeIds.has(entry.episodeId));
  const progressPercent = getCourseProgressPercent(episodes, courseProgress);

  return {
    course,
    episodes,
    episodesWithStatus,
    progress,
    progressPercent,
    activeCourseId,
    courses,
    // Lock states are wrong until the first progress snapshot arrives.
    loading: loading || !progressReady,
    error,
  };
}
