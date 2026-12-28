"use client";

import { useEffect, useRef, useState } from "react";
import type { EpisodeWithStatus } from "@/lib/types";

interface LessonPathProps {
  lessons: EpisodeWithStatus[];
  currentId: string | null;
  onSelect: (id: string) => void;
}

function describe(lesson: EpisodeWithStatus) {
  if (lesson.status === "completed") return "Done";
  if (lesson.status === "locked") return "Locked until the lesson before it is done";
  const watched = Math.floor(lesson.progress?.watchPercent ?? 0);
  return watched > 0 ? `${watched}% watched` : "Ready to watch";
}

/** Lessons drawn as a rising candlestick chart: filled is done, gold is next, outlined is locked. */
export default function LessonPath({ lessons, currentId, onSelect }: LessonPathProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLOListElement>(null);
  const shown =
    lessons.find((l) => l.id === hoveredId) ?? lessons.find((l) => l.id === currentId);

  useEffect(() => {
    const list = scrollRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && current) {
      list.scrollLeft = current.offsetLeft - list.clientWidth / 2;
    }
  }, [currentId, lessons.length]);

  if (lessons.length === 0) return null;

  return (
    <div>
      <ol className="custom-scrollbar relative flex items-end overflow-x-auto pb-1" ref={scrollRef}>
        {lessons.map((lesson, index) => {
          const locked = lesson.status === "locked";
          const done = lesson.status === "completed";
          const watched = Math.min(100, lesson.progress?.watchPercent ?? 0);
          const rise = lessons.length > 1 ? (index / (lessons.length - 1)) * 40 : 0;
          const current = lesson.id === currentId;

          return (
            <li className="shrink-0" key={lesson.id} style={{ paddingBottom: rise }}>
              <button
                aria-current={current ? "step" : undefined}
                aria-label={`Lesson ${index + 1}: ${lesson.title}. ${describe(lesson)}`}
                className={`group flex w-7 flex-col items-center rounded-md py-1 ${
                  locked ? "cursor-not-allowed" : "cursor-pointer"
                } ${current ? "bg-amber-500/15" : ""}`}
                disabled={locked}
                onBlur={() => setHoveredId(null)}
                onClick={() => onSelect(lesson.id)}
                onFocus={() => setHoveredId(lesson.id)}
                onMouseEnter={() => setHoveredId(lesson.id)}
                onMouseLeave={() => setHoveredId(null)}
                type="button"
              >
                <span className={`h-2 w-px ${locked ? "bg-slate-400/40" : done ? "bg-teal-500" : "bg-amber-500"}`} />
                <span
                  className={`relative h-9 w-3.5 overflow-hidden rounded-[3px] border transition-transform ${
                    locked
                      ? "border-dashed border-slate-400/60"
                      : done
                        ? "border-teal-500 bg-teal-500 group-hover:-translate-y-0.5"
                        : "border-amber-500 group-hover:-translate-y-0.5"
                  }`}
                >
                  {!locked && !done && (
                    <span className="absolute inset-x-0 bottom-0 bg-amber-500" style={{ height: `${watched}%` }} />
                  )}
                </span>
                <span className={`h-2 w-px ${locked ? "bg-slate-400/40" : done ? "bg-teal-500" : "bg-amber-500"}`} />
              </button>
            </li>
          );
        })}
      </ol>
      {shown && (
        <p className="mt-2 text-body-sm">
          <span className="line-clamp-2 font-semibold">
            Lesson {lessons.indexOf(shown) + 1}: {shown.title}
          </span>
          <span className="block opacity-70">{describe(shown)}</span>
        </p>
      )}
    </div>
  );
}
