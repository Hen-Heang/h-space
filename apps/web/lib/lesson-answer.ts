import type { LessonExercise } from "@/lib/types"

/**
 * Normalizes a typed lesson answer for comparison: Unicode NFC, lowercase,
 * no whitespace at all (Korean spacing, 띄어쓰기, varies a lot and isn't what
 * these exercises test), no punctuation or quotes, and no leading "-"/"~"
 * (learners often type an ending the way lessons write it, as "-기").
 */
export function normalizeLessonAnswer(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s.,!?~…·。、'’‘"“”()[\]]/g, "")
    .replace(/^[-–—]+/, "")
}

/** Every answer a typed exercise accepts: `answer` plus any `acceptedAnswers`. */
export function acceptedLessonAnswers(exercise: LessonExercise): string[] {
  return [exercise.answer ?? "", ...(exercise.acceptedAnswers ?? [])].filter(
    (answer) => answer.trim() !== "",
  )
}

/**
 * The one grader for Foundations exercises — the per-question feedback in
 * LessonRunner and the lesson score (useFoundations' gradeLocally) both use
 * it, so the two can never disagree. Multiple choice compares the chosen
 * index; a typed answer matches any accepted answer after normalization.
 */
export function isLessonAnswerCorrect(
  exercise: LessonExercise,
  given: number | string | undefined,
): boolean {
  if (exercise.type === "multiple-choice") return given === exercise.answerIndex
  if (given === undefined || typeof given === "number") return false
  const normalized = normalizeLessonAnswer(given)
  if (!normalized) return false
  return acceptedLessonAnswers(exercise).some(
    (answer) => normalizeLessonAnswer(answer) === normalized,
  )
}
