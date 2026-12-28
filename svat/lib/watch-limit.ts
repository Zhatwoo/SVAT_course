/** Seconds playback may run ahead of the furthest watched point between two checks. */
const SLACK_SECONDS = 5;

/**
 * Decides whether the current position was really watched or skipped to.
 * `furthest` is a percent; `rewindTo` (seconds) is set when the viewer skipped ahead.
 */
export function trackWatched(current: number, duration: number, furthest: number) {
  const percent = (current / duration) * 100;
  if (percent > furthest + (SLACK_SECONDS / duration) * 100) {
    return { furthest, rewindTo: (furthest / 100) * duration };
  }
  return { furthest: Math.max(furthest, percent), rewindTo: null };
}
