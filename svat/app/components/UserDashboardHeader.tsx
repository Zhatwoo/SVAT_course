"use client";

import Link from "next/link";

interface ContinueCourseHeaderData {
  courseHref: string;
}

interface UserDashboardHeaderProps {
  firstName: string;
  overallProgress: number;
  continueCourse: ContinueCourseHeaderData | null;
}

export default function UserDashboardHeader({
  firstName,
  overallProgress,
  continueCourse,
}: UserDashboardHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-1 text-label-sm font-semibold uppercase tracking-[0.16em] text-secondary">
          Dashboard
        </p>
        <h1 className="font-headline-lg text-headline-lg text-primary">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
          You&apos;re {overallProgress}% through your courses. Keep the momentum going.
        </p>
      </div>
      {continueCourse && (
        <Link
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-secondary px-5 py-3 font-label-md text-label-md text-on-secondary shadow-sm hover:opacity-90 active:scale-[0.98]"
          href={continueCourse.courseHref}
        >
          <span
            className="material-symbols-outlined text-[20px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            play_circle
          </span>
          Continue learning
        </Link>
      )}
    </div>
  );
}
