// Pure selectors behind the /home daily dashboard. Kept framework-free so the
// card components stay thin and this logic stays unit-testable.

import { getTaskDateKey } from "@/lib/calendar"
import { goalDateKey } from "@/lib/goal-dates"
import { hasNoDuration } from "@/lib/goal-health"
import { goalLifecycle, goalTaskProgressFor } from "@/lib/goal-status"
import type { Goal } from "@/lib/goals"
import { selectNextBestAction, type NextBestAction } from "@/lib/next-best-action"
import type { Task } from "@/lib/tasks"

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

/**
 * Task completion for a goal, or null when it has no tasks to measure. The
 * arithmetic is lib/goal-status.ts's — the same numbers MCP reports.
 */
export function goalTaskProgress(
  goal: Goal,
): { completed: number; total: number; pct: number } | null {
  const progress = goalTaskProgressFor(goal.taskCounts)
  if (progress.percent == null) return null
  return { completed: progress.completed, total: progress.total, pct: progress.percent }
}

// ── Current focus (Hengo V2) ─────────────────────────────────────────────────

/** Why a goal was picked as the current focus — the first rule that decided it. */
export type FocusReason = "starred" | "upcoming_work" | "deadline" | "first_active"

export interface FocusGoal {
  goal: Goal
  reason: FocusReason
  /** The one task to do next, or null when the goal has no open, unblocked task. */
  next: NextBestAction | null
  /** Open tasks that can be worked on (not blocked). */
  actionableCount: number
}

/**
 * Open tasks that can be worked on now: not done and not blocked. `completed`
 * is the authority on done, as in `resolveTaskStatus`: a task reopened by a
 * writer that only clears the boolean keeps a stale `status: "completed"` and
 * is open work.
 */
export function actionableTasks(tasks: readonly Task[] | undefined): Task[] {
  return (tasks ?? []).filter((t) => !t.completed && t.status !== "blocked")
}

/**
 * Where a task on Home leads: its goal's Tasks page with the task opened.
 * The goal's Overview does not read `?task=`, so a link to it would show the
 * same screen for every task.
 */
export function goalTaskHref(goalId: string, taskId: string): string {
  return `/goals/${goalId}/tasks?task=${taskId}`
}

const FAR = "9999-12-31"

/**
 * The one goal Home leads with. No stored "primary goal" field: it is chosen
 * from what is already known, in this order —
 *
 * 1. a starred goal (the user's own mark of what matters);
 * 2. a goal with work that can be done (an open, unblocked task) — the one
 *    whose next task is due soonest;
 * 3. the nearest target date;
 * 4. the most recently created active goal.
 *
 * Each rule only breaks ties left by the one before it, so with several
 * starred goals the one with the soonest task wins. Completed and archived
 * goals are never chosen. Same inputs, same answer.
 */
export function selectFocusGoal(goals: readonly Goal[], todayYmd: string): FocusGoal | null {
  const active = goals.filter((g) => goalLifecycle(g.status) === "active")
  if (active.length === 0) return null

  const facts = active.map((goal) => {
    const open = actionableTasks(goal.tasks)
    const nextDue = open
      .map((t) => getTaskDateKey(t.end_date) ?? getTaskDateKey(t.start_date))
      .filter((key): key is string => key != null)
      .sort()[0]
    return {
      goal,
      starred: Boolean(goal.isStarred),
      open,
      nextDue: nextDue ?? FAR,
      target: (hasNoDuration(goal) ? null : goalDateKey(goal.target_date)) ?? FAR,
    }
  })

  const [best] = [...facts].sort(
    (a, b) =>
      Number(b.starred) - Number(a.starred) ||
      Number(b.open.length > 0) - Number(a.open.length > 0) ||
      a.nextDue.localeCompare(b.nextDue) ||
      a.target.localeCompare(b.target) ||
      (b.goal.created_at ?? "").localeCompare(a.goal.created_at ?? "") ||
      a.goal.id.localeCompare(b.goal.id),
  )

  const reason: FocusReason = best.starred
    ? "starred"
    : best.open.length > 0
      ? "upcoming_work"
      : best.target !== FAR
        ? "deadline"
        : "first_active"

  return {
    goal: best.goal,
    reason,
    next: selectNextBestAction({
      tasks: best.open,
      keyResults: best.goal.keyResults,
      todayYmd,
    }),
    actionableCount: best.open.length,
  }
}

/** How many of Home's "Today" rows are shown before "View all". */
export const TODAY_ACTION_LIMIT = 3

export interface SuggestedAction {
  task: Task
  goalId: string
  goalTitle: string
}

/**
 * Suggestions for Home's "Today" when fewer than three real tasks are due:
 * the next open task of each active goal, focus goal first. These are tasks
 * that already exist (dated later, or undated) — nothing is created, and they
 * are shown apart from the tasks actually due today. Tasks already listed as
 * due today, and blocked or finished ones, are left out.
 */
export function selectSuggestedActions(
  goals: readonly Goal[],
  todayYmd: string,
  options: { excludeTaskIds?: ReadonlySet<string>; limit?: number; focusGoalId?: string } = {},
): SuggestedAction[] {
  const { excludeTaskIds = new Set<string>(), limit = TODAY_ACTION_LIMIT, focusGoalId } = options
  if (limit <= 0) return []
  const ordered = selectActiveGoals([...goals], goals.length).sort(
    (a, b) => Number(b.id === focusGoalId) - Number(a.id === focusGoalId),
  )
  const result: SuggestedAction[] = []
  for (const goal of ordered) {
    if (result.length >= limit) break
    const next = selectNextBestAction({
      tasks: actionableTasks(goal.tasks).filter((t) => !excludeTaskIds.has(t.id)),
      keyResults: goal.keyResults,
      todayYmd,
    })
    if (next) result.push({ task: next.task, goalId: goal.id, goalTitle: goal.title })
  }
  return result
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
