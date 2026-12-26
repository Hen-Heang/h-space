// Pure, deterministic goal-health engine (Goal System v2 — see
// docs/goal-system-v2-audit.md). No AI here by design — this is the
// first-version heuristic the spec asks for before any AI enhancement layers
// on top of it. Every input is a plain value (the clock is passed in) so this
// is fully unit-testable and has no dependency on Supabase or React.
import { daysBetweenDateKeys, goalDateKey } from "@/lib/goal-dates"
import { allKeyResultsAchieved, clampPercent, computeGoalProgress } from "@/lib/goal-progress"
import type { Goal, GoalHealthStatus } from "@/lib/goals"
import { todayInAppTimezone } from "@/lib/task-status"

export interface GoalHealthInput {
  /** Goal.status — "completed" short-circuits everything else. */
  goalStatus: string
  hasKeyResults: boolean
  /** Weighted key-result progress (0–100), or null if it can't be computed yet. */
  outcomeProgress: number | null
  allKeyResultsAchieved: boolean
  /** Total task count. */
  activityTotalTasks: number
  /**
   * Completed task count. Only consulted for goals without key results, where
   * task completion is the only evidence of progress. Optional for callers
   * that don't have it; without it a goal with tasks falls back to the old
   * "attention" answer.
   */
  activityCompletedTasks?: number
  targetDate: string | null
  startDate: string | null
  /** Used as the pace start when the goal has no explicit start date. */
  createdAt?: string | null
  noDuration: boolean
  now: Date
  /**
   * Today as a civil date in the planning timezone. Defaults to `now` read in
   * that timezone, so a server in UTC and a browser in Seoul agree on which
   * day a deadline passes.
   */
  todayYmd?: string
  /** Days since the most recent completed task/activity, or null if there's never been any. */
  daysSinceLastActivity: number | null
  overdueHighImpactTaskCount: number
}

export interface GoalHealth {
  status: GoalHealthStatus
  reason: string
}

type RiskStatus = Extract<GoalHealthStatus, "attention" | "at_risk" | "blocked">
type Candidate = { status: RiskStatus; reason: string }

const SEVERITY: Record<Extract<GoalHealthStatus, "on_track"> | RiskStatus, number> = {
  on_track: 0,
  attention: 1,
  at_risk: 2,
  blocked: 3,
}

/** Progress this far behind the calendar reads as "attention" / "at risk". */
export const PACE_ATTENTION_DEFICIT = 10
export const PACE_AT_RISK_DEFICIT = 25

/**
 * How far `progress` (0–100) is behind where the calendar says it should be,
 * or null when there is nothing to compare against: no start, no deadline, or
 * a deadline on or before the start.
 */
export function paceDeficit(
  progress: number,
  todayYmd: string,
  startYmd: string | null,
  targetYmd: string | null,
): number | null {
  if (!startYmd || !targetYmd) return null
  const totalDays = daysBetweenDateKeys(startYmd, targetYmd)
  if (totalDays <= 0) return null
  const expected = clampPercent((daysBetweenDateKeys(startYmd, todayYmd) / totalDays) * 100)
  return expected - progress
}

const paceCandidate = (deficit: number | null): Candidate | null => {
  if (deficit == null || deficit <= PACE_ATTENTION_DEFICIT) return null
  return {
    status: deficit > PACE_AT_RISK_DEFICIT ? "at_risk" : "attention",
    reason: `Progress is ${Math.round(deficit)}% behind the expected pace.`,
  }
}

/** Signals that only the goal detail page can supply (it has the task list). */
const activityCandidates = (input: GoalHealthInput): Candidate[] => {
  const candidates: Candidate[] = []
  if (input.overdueHighImpactTaskCount > 0) {
    candidates.push({
      status: input.overdueHighImpactTaskCount >= 3 ? "at_risk" : "attention",
      reason: `${input.overdueHighImpactTaskCount} overdue high-impact task${input.overdueHighImpactTaskCount === 1 ? "" : "s"} need attention.`,
    })
  }
  if (input.daysSinceLastActivity != null && input.daysSinceLastActivity >= 7) {
    candidates.push({
      status: input.daysSinceLastActivity >= 14 ? "at_risk" : "attention",
      reason: `No high-impact action has been completed in ${input.daysSinceLastActivity} days.`,
    })
  }
  return candidates
}

const worst = (candidates: Candidate[]): Candidate =>
  candidates.reduce((acc, candidate) =>
    SEVERITY[candidate.status] > SEVERITY[acc.status] ? candidate : acc,
  )

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

/**
 * Deterministic health status + a short human-readable reason. Priority
 * order: explicit completion > the most severe of {deadline, pace, overdue
 * high-impact tasks, inactivity} > a plain progress answer.
 *
 * Progress is measured by key results when the goal has them, and by task
 * completion when it doesn't. Dates are compared as civil days in the
 * planning timezone (see lib/goal-dates.ts). Full rules:
 * docs/hengo-v2/goal-progress-rules.md at the repo root.
 */
export const computeGoalHealth = (input: GoalHealthInput): GoalHealth => {
  if (input.goalStatus === "completed") {
    return { status: "completed", reason: "Goal marked complete." }
  }

  const today = input.todayYmd ?? todayInAppTimezone(input.now)
  const targetYmd = input.noDuration ? null : goalDateKey(input.targetDate)
  const startYmd = goalDateKey(input.startDate) ?? goalDateKey(input.createdAt)
  const daysRemaining = targetYmd ? daysBetweenDateKeys(today, targetYmd) : null
  const overdueDays = daysRemaining != null && daysRemaining < 0 ? -daysRemaining : 0

  if (!input.hasKeyResults) {
    const total = input.activityTotalTasks
    if (total === 0) {
      return {
        status: "not_started",
        reason:
          "No key results or tasks yet — add key results to start tracking real outcome progress.",
      }
    }
    const completed = input.activityCompletedTasks
    if (completed == null) {
      // The caller doesn't know how many tasks are done, so there is no
      // evidence either way.
      return {
        status: "attention",
        reason: "No key results defined yet — showing legacy task-completion activity only.",
      }
    }
    // Every task done is not the same as the goal being achieved — there's no
    // outcome measure to say so — so it isn't "completed". But it isn't
    // behind either. The status is on track; the reason asks the owner to
    // confirm the outcome. A passed deadline still needs a decision.
    if (completed >= total) {
      return overdueDays > 0
        ? {
            status: "attention",
            reason:
              "All tasks are done and the deadline has passed — mark the goal complete if its outcome was reached.",
          }
        : {
            status: "on_track",
            reason:
              "All tasks are done — mark the goal complete once its outcome is reached, or add key results to measure it.",
          }
    }

    const done = `${completed} of ${plural(total, "task")} done`
    const candidates = activityCandidates(input)
    if (overdueDays > 0) {
      candidates.push({
        status: "at_risk",
        reason: `Deadline passed ${plural(overdueDays, "day")} ago with ${done}.`,
      })
    } else {
      const percent = clampPercent(Math.round((completed / total) * 100))
      const pace = paceCandidate(paceDeficit(percent, today, startYmd, targetYmd))
      if (pace) candidates.push(pace)
    }
    if (candidates.length > 0) return worst(candidates)
    return completed === 0
      ? { status: "not_started", reason: `None of the ${plural(total, "task")} is done yet.` }
      : { status: "on_track", reason: `${done}.` }
  }

  if (input.allKeyResultsAchieved) {
    return { status: "on_track", reason: "All key results are complete." }
  }

  const outcomeProgress = input.outcomeProgress ?? 0
  const candidates = activityCandidates(input)

  if (overdueDays > 0) {
    candidates.push({
      status: "blocked",
      reason: `Deadline passed ${plural(overdueDays, "day")} ago with outcome progress at ${Math.round(outcomeProgress)}%.`,
    })
  } else {
    const pace = paceCandidate(paceDeficit(outcomeProgress, today, startYmd, targetYmd))
    if (pace) candidates.push(pace)
  }

  if (candidates.length === 0) {
    return { status: "on_track", reason: "Progress matches the expected pace." }
  }
  return worst(candidates)
}

/**
 * The parts of a goal the status rules read. Both the browser's `Goal` and the
 * MCP server's goal row satisfy it, so one function serves both.
 */
export interface GoalStatusSource {
  status: string | null
  target_date: string | null
  created_at?: string | null
  no_duration?: boolean | null
  metadata?: { start_date?: string; no_duration?: boolean } | null
  taskCounts?: { total: number; completed: number } | null
  keyResults?: Parameters<typeof computeGoalProgress>[1] | null
}

/** Signals only a caller holding the goal's full task list can supply. */
export interface GoalActivitySignals {
  daysSinceLastActivity: number | null
  overdueHighImpactTaskCount: number
}

const NO_ACTIVITY_SIGNALS: GoalActivitySignals = {
  daysSinceLastActivity: null,
  overdueHighImpactTaskCount: 0,
}

export const hasNoDuration = (goal: GoalStatusSource): boolean =>
  Boolean(goal.no_duration || goal.metadata?.no_duration)

/** Health for any goal-shaped value. `now` is read in the planning timezone. */
export const computeGoalHealthFor = (
  goal: GoalStatusSource,
  now: Date,
  signals: GoalActivitySignals = NO_ACTIVITY_SIGNALS,
  todayYmd?: string,
): GoalHealth => {
  const keyResults = goal.keyResults ?? []
  const progress = computeGoalProgress(goal.taskCounts, keyResults)
  return computeGoalHealth({
    goalStatus: goal.status ?? "active",
    hasKeyResults: progress.hasActiveKeyResults,
    outcomeProgress: progress.outcomeProgress,
    allKeyResultsAchieved: progress.hasActiveKeyResults ? allKeyResultsAchieved(keyResults) : false,
    activityTotalTasks: progress.activityProgress.total,
    activityCompletedTasks: progress.activityProgress.completed,
    targetDate: goal.target_date,
    startDate: goal.metadata?.start_date ?? null,
    createdAt: goal.created_at ?? null,
    noDuration: hasNoDuration(goal),
    now,
    todayYmd,
    ...signals,
  })
}

/**
 * Health for a goal as it appears in a list (the Goals page, Home), from the
 * goal row alone. Lists don't fetch each goal's task detail, so the
 * overdue-high-impact and inactivity signals are omitted — the goal detail
 * page computes those from its full task list.
 */
export const computeListGoalHealth = (goal: Goal, now: Date): GoalHealth =>
  computeGoalHealthFor(goal, now)
