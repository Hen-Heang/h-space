import type { LessonDetail, LessonExercise } from "@/lib/types"

// Interleaved review: a lesson's practice ends with a few questions from
// earlier lessons in the same track, so older patterns come back mixed in
// with new ones instead of only in their own lesson. They are practice only —
// the lesson's score counts its own exercises (gradeLocally grades
// lesson.exercises by index, so these extra answers are ignored).

export type MixedReviewItem = {
  exercise: LessonExercise
  fromLesson: { id: string; order: number; title: string }
}

export const MIXED_REVIEW_COUNT = 2

// Small deterministic hash → PRNG, so a seed (lesson + day) gives the same
// picks across re-renders and tests, and a different mix on another day.
function hashSeed(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function random(seed: string): () => number {
  let state = hashSeed(seed) || 1
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 4294967296
  }
}

export function pickMixedReview(
  trackLessons: LessonDetail[],
  current: { id: string; order: number },
  seed: string,
  count: number = MIXED_REVIEW_COUNT,
): MixedReviewItem[] {
  const earlier = trackLessons.filter(
    (lesson) =>
      lesson.id !== current.id && lesson.order < current.order && lesson.exercises.length > 0,
  )
  const rand = random(`${current.id}:${seed}`)
  const shuffled = [...earlier]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
    .slice(0, count)
    .sort((a, b) => a.order - b.order)
    .map((lesson) => {
      const exercise = lesson.exercises[Math.floor(rand() * lesson.exercises.length)]
      return {
        exercise: { ...exercise, id: `review:${lesson.id}:${exercise.id}` },
        fromLesson: { id: lesson.id, order: lesson.order, title: lesson.title },
      }
    })
}
