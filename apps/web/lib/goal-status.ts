// One answer to "how is this goal doing?", shared by the web UI and the MCP
// tools so they can never disagree. Pure: no Supabase, no React, no clock
// except the one passed in.
//
// Three separate facts, on purpose (docs/hengo-v2/goal-progress-rules.md at
// the repo root):
//
//   lifecycle     what the owner decided: active, completed or archived
//   taskProgress  how many of the goal's tasks are done
//   deadline      where today sits against the target date
//
// Finishing every task never completes a goal, and a goal marked complete is
// complete whatever its tasks say. `health` is the existing single label
// (lib/goal-health.ts), kept for the badge the Goals list already shows.
import { daysBetweenDateKeys, goalDateKey } from "@/lib/goal-dates"
import {
  PACE_AT_RISK_DEFICIT,
  computeGoalHealthFor,
  hasNoDuration,
  paceDeficit,
  type GoalActivitySignals,
  type GoalHealth,
  type GoalStatusSource,
} from "@/lib/goal-health"
import { clampPercent, computeGoalProgress } from "@/lib/goal-progress"
import { todayInAppTimezone } from "@/lib/task-status"

export type { GoalStatusSource }

export type GoalLifecycle = "active" | "completed" | "archived"

export type GoalTaskProgressState = "no_tasks" | "not_started" | "in_progress" | "all_done"

/**
 * `upcoming`: there is a deadline ahead but nothing to judge the pace by (no
 * tasks or key results yet, or no start date). `on_track` and `at_risk` are
 * only ever returned with that evidence.
 */
export type GoalDeadlineState =
  "no_deadline" | "upcoming" | "on_track" | "at_risk" | "overdue" | "completed"

export interface GoalTaskProgress {
  state: GoalTaskProgressState
  total: number
  completed: number
  incomplete: number
  /** Whole percent, 0–100. Null when the goal has no tasks — never a fake 0%. */
  percent: number | null
}

export interface GoalDeadline {
  state: GoalDeadlineState
  /** Civil day in the planning timezone. */
  targetDate: string | null
  /** Negative once the deadline has passed. Null without a deadline. */
  daysRemaining: number | null
}

export interface GoalStatus {
  lifecycle: GoalLifecycle
  taskProgress: GoalTaskProgress
  deadline: GoalDeadline
  /** Weighted key-result progress, or null when the goal has no key results. */
  outcomePercent: number | null
  health: GoalHealth
}

export const GOAL_TASK_PROGRESS_LABELS: Record<GoalTaskProgressState, string> = {
  no_tasks: "No tasks yet",
  not_started: "Not started",
  in_progress: "In progress",
  all_done: "All tasks done",
}

export const GOAL_DEADLINE_LABELS: Record<GoalDeadlineState, string> = {
  no_deadline: "No deadline",
  upcoming: "Deadline ahead",
  on_track: "On track",
  at_risk: "At risk",
  overdue: "Overdue",
  completed: "Completed",
}

/** Anything that isn't explicitly completed or archived is still active. */
export function goalLifecycle(status: string | null | undefined): GoalLifecycle {
  if (status === "completed") return "completed"
  if (status === "archived") return "archived"
  return "active"
}

/**
 * Task completion for a goal. Every task row counts once: the task model has
 * no subtasks, no archived tasks and no soft delete, so there is nothing to
 * exclude or double-count. A blocked task is still an open task.
 */
export function goalTaskProgressFor(
  counts: { total: number; completed: number } | null | undefined,
): GoalTaskProgress {
  const total = Math.max(0, Math.trunc(counts?.total ?? 0))
  const completed = Math.min(total, Math.max(0, Math.trunc(counts?.completed ?? 0)))
  const incomplete = total - completed
  if (total === 0) return { state: "no_tasks", total, completed, incomplete, percent: null }
  const percent = clampPercent(Math.round((completed / total) * 100))
  const state: GoalTaskProgressState =
    completed === 0 ? "not_started" : completed === total ? "all_done" : "in_progress"
  return { state, total, completed, incomplete, percent }
}

function goalDeadlineFor(
  goal: GoalStatusSource,
  lifecycle: GoalLifecycle,
  taskProgress: GoalTaskProgress,
  outcomePercent: number | null,
  todayYmd: string,
): GoalDeadline {
  const targetDate = hasNoDuration(goal) ? null : goalDateKey(goal.target_date)
  if (lifecycle === "completed") return { state: "completed", targetDate, daysRemaining: null }
  // An archived goal is no longer being worked towards a date.
  if (lifecycle === "archived" || targetDate == null) {
    return { state: "no_deadline", targetDate, daysRemaining: null }
  }
  const daysRemaining = daysBetweenDateKeys(todayYmd, targetDate)
  if (daysRemaining < 0) return { state: "overdue", targetDate, daysRemaining }

  // Key results measure the outcome; without them, task completion is the
  // only evidence there is.
  const evidence = outcomePercent ?? taskProgress.percent
  const startYmd = goalDateKey(goal.metadata?.start_date) ?? goalDateKey(goal.created_at)
  const deficit = evidence == null ? null : paceDeficit(evidence, todayYmd, startYmd, targetDate)
  if (deficit == null) return { state: "upcoming", targetDate, daysRemaining }
  return {
    state: deficit > PACE_AT_RISK_DEFICIT ? "at_risk" : "on_track",
    targetDate,
    daysRemaining,
  }
}

export interface GoalStatusOptions {
  /** Defaults to the current instant. */
  now?: Date
  /** Civil today in the planning timezone; defaults to `now` read there. */
  todayYmd?: string
  signals?: GoalActivitySignals
}

export function summarizeGoalStatus(
  goal: GoalStatusSource,
  options: GoalStatusOptions = {},
): GoalStatus {
  const now = options.now ?? new Date()
  const todayYmd = options.todayYmd ?? todayInAppTimezone(now)
  const lifecycle = goalLifecycle(goal.status)
  const taskProgress = goalTaskProgressFor(goal.taskCounts)
  const { outcomeProgress } = computeGoalProgress(goal.taskCounts, goal.keyResults ?? [])
  return {
    lifecycle,
    taskProgress,
    deadline: goalDeadlineFor(goal, lifecycle, taskProgress, outcomeProgress, todayYmd),
    outcomePercent: outcomeProgress,
    health: computeGoalHealthFor(goal, now, options.signals, todayYmd),
  }
}

/** "Feb 28, 2027" for a civil date key — the same day in every timezone. */
export function formatDateKey(key: string): string {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * One short line for a goal's deadline: "Due Feb 28, 2027 · 64 days left",
 * "Due today", "6 days overdue", or "No deadline". Never claims on track or
 * at risk — that is the deadline state's label, shown separately.
 */
export function describeDeadline(deadline: GoalStatus["deadline"]): string {
  const { targetDate, daysRemaining, state } = deadline
  if (state === "completed") return "Completed"
  if (!targetDate || daysRemaining == null) return "No deadline"
  if (daysRemaining < 0) {
    const days = -daysRemaining
    return `${days} ${days === 1 ? "day" : "days"} overdue · was due ${formatDateKey(targetDate)}`
  }
  if (daysRemaining === 0) return "Due today"
  return `Due ${formatDateKey(targetDate)} · ${daysRemaining} ${daysRemaining === 1 ? "day" : "days"} left`
}

/** "3 of 14 tasks done" / "No tasks yet" — the words beside a progress bar. */
export function describeTaskProgress(progress: GoalStatus["taskProgress"]): string {
  if (progress.total === 0) return GOAL_TASK_PROGRESS_LABELS.no_tasks
  return `${progress.completed} of ${progress.total} ${progress.total === 1 ? "task" : "tasks"} done`
}
