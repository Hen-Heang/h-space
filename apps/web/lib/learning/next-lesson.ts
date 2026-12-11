import { nextIncompleteLesson } from "@/lib/learning/course"
import type { LearnTrack } from "@/lib/types"

/** Foundations tracks in the order a learner works through them. */
export const FOUNDATIONS_TRACK_ORDER: Array<{ track: LearnTrack; label: string }> = [
  { track: "survival", label: "Survival" },
  { track: "alphabet", label: "Alphabet" },
  { track: "grammar", label: "Grammar" },
]

export type TrackLessons<T> = { track: LearnTrack; label: string; lessons: T[] }

/**
 * What Today's lesson card shows: the first track (in learning order) with a
 * lesson left, and that lesson. When every track is finished, the last track
 * with no next lesson, so the card can say "All completed".
 */
export function pickNextLesson<T extends { completed: boolean }>(
  tracks: TrackLessons<T>[],
): { track: TrackLessons<T>; next: T | undefined } | undefined {
  const withLessons = tracks.filter((t) => t.lessons.length > 0)
  for (const track of withLessons) {
    const next = nextIncompleteLesson(track.lessons)
    if (next) return { track, next }
  }
  const last = withLessons.at(-1)
  return last ? { track: last, next: undefined } : undefined
}
