"use client"

import { CourseProgress } from "@/components/learn/CourseProgress"
import { useFoundationsLessons } from "@/hooks/useFoundations"
import { FOUNDATIONS_TRACK_ORDER, pickNextLesson } from "@/lib/learning/next-lesson"

/**
 * Today's link into the Foundations lessons: the next lesson to take, in the
 * track the learner is on, with that track's progress. Lessons used to be
 * reachable only from Library › Grammar.
 */
export function TodayLessonCard() {
  const survival = useFoundationsLessons("survival")
  const alphabet = useFoundationsLessons("alphabet")
  const grammar = useFoundationsLessons("grammar")
  const byTrack = { survival, alphabet, grammar }

  // Wait for saved progress, so the card never flashes "Lesson 1".
  if (!survival.progressLoaded || !alphabet.progressLoaded || !grammar.progressLoaded) return null

  const picked = pickNextLesson(
    FOUNDATIONS_TRACK_ORDER.map(({ track, label }) => ({
      track,
      label,
      lessons: byTrack[track].lessons,
    })),
  )
  if (!picked) return null

  const { track, next } = picked
  return (
    <CourseProgress
      title={`${track.label} lessons`}
      completed={track.lessons.filter((lesson) => lesson.completed).length}
      total={track.lessons.length}
      continueHref={next ? `/learn/${next.id}` : undefined}
      continueLabel={next ? `Lesson ${next.order}: ${next.title}` : undefined}
    />
  )
}
