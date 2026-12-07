// Pure selectors behind the /home daily dashboard. Kept framework-free so the
// card components stay thin and this logic stays unit-testable.

import type { Goal } from "@/lib/goals"

const INACTIVE_GOAL_STATUSES = new Set(["completed", "archived"])

/**
 * Goals worth surfacing on Today: not completed/archived, starred first, then
 * the nearest target date (undated last), then most recently created.
 */
export function selectActiveGoals(goals: Goal[], limit = 3): Goal[] {
  const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : Infinity)
  return goals
    .filter((g) => !INACTIVE_GOAL_STATUSES.has(g.status))
    .sort((a, b) => {
      const star = Number(!!b.isStarred) - Number(!!a.isStarred)
      if (star !== 0) return star
      const due = time(a.target_date) - time(b.target_date)
      if (due !== 0 && !Number.isNaN(due)) return due
      return time(b.created_at) - time(a.created_at)
    })
    .slice(0, limit)
}

/** Task completion for a goal, or null when it has no tasks to measure. */
export function goalTaskProgress(
  goal: Goal,
): { completed: number; total: number; pct: number } | null {
  const counts = goal.taskCounts
  if (!counts || counts.total === 0) return null
  return {
    completed: counts.completed,
    total: counts.total,
    pct: Math.round((counts.completed / counts.total) * 100),
  }
}

/** Where Home's flashcard link goes: Vocabulary, straight into the next due batch. */
export const FLASHCARD_REVIEW_HREF = "/vocab?review=session"

/**
 * Label for Home's flashcard link. The due count is shown only when it is
 * actually known (loaded without error) and positive — a failed or pending
 * count is never presented as "0 due" or as a number at all.
 */
export function flashcardReviewLabel(dueCount: number, known: boolean): string {
  if (!known || !Number.isFinite(dueCount) || dueCount <= 0) return "Review flashcards"
  return `Review flashcards · ${dueCount} due`
}
