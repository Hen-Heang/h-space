// list_goals / get_goal — read-only, scoped by RLS to goals the caller owns
// or has been shared into (see lib/mcp/context.ts and the RLS notes in the
// plan: goals.SELECT admits owner, public, and goal_members rows). isOwner
// is always computed and returned so a shared goal is never presented as the
// caller's own.
import { z } from "zod"
import type { McpServer } from "@modelcontextprotocol/server"
import type { McpContext } from "../context"
import type { GoalKeyResult } from "@/lib/goal-key-results"
import { summarizeGoalStatus } from "@/lib/goal-status"
import { uuidSchema } from "./schemas"
import { instrumentedTool } from "./instrument"

// Blueprint: lib/api/goals.ts's GOAL_SELECT / enrichGoal — re-implemented
// here against the per-request client (lib/api/* is browser-bound and must
// not be imported server-side; see AGENTS.md and lib/mcp/server.ts's header).
// Exported for create-goal.ts / update-goal.ts, which re-fetch the same
// shape after a write so their result matches what list_goals/get_goal report.
export const GOAL_SELECT = "*, goal_stars(user_id), tasks(id, completed), goal_key_results(*)"

export interface GoalRow {
  id: string
  title: string
  description: string
  status: string | null
  target_date: string | null
  created_at?: string | null
  no_duration?: boolean | null
  metadata?: { start_date?: string; no_duration?: boolean } | null
  /**
   * Stored columns that nothing writes — `health_status` keeps its
   * `'not_started'` default on every row. Never returned: health is derived
   * (see `toSummary`).
   */
  health_status?: string | null
  health_reason?: string | null
  outcome_statement: string | null
  success_definition: string | null
  motivation: string | null
  review_frequency: string | null
  last_reviewed_at: string | null
  user_id: string
  goal_stars?: { user_id: string }[] | null
  tasks?: { id: string; completed: boolean }[] | null
  goal_key_results?: GoalKeyResult[] | null
}

const keyResultSchema = z.object({
  id: z.string(),
  title: z.string(),
  targetValue: z.number().nullable(),
  currentValue: z.number().nullable(),
  unit: z.string().nullable(),
})

const taskProgressSchema = z.object({
  state: z.enum(["no_tasks", "not_started", "in_progress", "all_done"]),
  /** Whole percent of tasks done; null when the goal has no tasks. */
  percent: z.number().nullable(),
})

const deadlineSchema = z.object({
  state: z.enum(["no_deadline", "upcoming", "on_track", "at_risk", "overdue", "completed"]),
  /** Negative once overdue; null without a deadline. */
  daysRemaining: z.number().nullable(),
})

export const goalSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.string(),
  targetDate: z.string().nullable(),
  healthStatus: z.string().nullable(),
  isOwner: z.boolean(),
  isStarred: z.boolean(),
  taskCounts: z.object({ total: z.number(), completed: z.number(), incomplete: z.number() }),
  // Added in surface 0.3.0. Optional so a client validating against the
  // older shape keeps working.
  lifecycle: z.enum(["active", "completed", "archived"]).optional(),
  taskProgress: taskProgressSchema.optional(),
  deadline: deadlineSchema.optional(),
  healthReason: z.string().nullable().optional(),
  /** Weighted key-result progress; null when the goal has no key results. */
  outcomePercent: z.number().nullable().optional(),
})

export const goalDetailSchema = goalSummarySchema.extend({
  outcomeStatement: z.string().nullable(),
  successDefinition: z.string().nullable(),
  motivation: z.string().nullable(),
  reviewFrequency: z.string().nullable(),
  healthReason: z.string().nullable(),
  lastReviewedAt: z.string().nullable(),
  keyResults: z.array(keyResultSchema),
})

/**
 * `healthStatus`, `taskProgress` and `deadline` come from the same pure rules
 * the web UI uses (lib/goal-status.ts), read in the planning timezone — so a
 * goal reads the same in ChatGPT, Claude and the Goals page.
 */
export function toSummary(row: GoalRow, userId: string, now: Date = new Date()) {
  const tasks = row.tasks ?? []
  const total = tasks.length
  const completed = tasks.filter((t) => t.completed).length
  const summary = summarizeGoalStatus(
    {
      status: row.status,
      target_date: row.target_date,
      created_at: row.created_at,
      no_duration: row.no_duration,
      metadata: row.metadata,
      taskCounts: { total, completed },
      keyResults: row.goal_key_results ?? [],
    },
    { now },
  )
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status ?? "active",
    targetDate: row.target_date,
    healthStatus: summary.health.status as string,
    healthReason: summary.health.reason,
    isOwner: row.user_id === userId,
    isStarred: Boolean(row.goal_stars?.some((s) => s.user_id === userId)),
    taskCounts: { total, completed, incomplete: total - completed },
    lifecycle: summary.lifecycle,
    taskProgress: { state: summary.taskProgress.state, percent: summary.taskProgress.percent },
    deadline: { state: summary.deadline.state, daysRemaining: summary.deadline.daysRemaining },
    outcomePercent: summary.outcomePercent,
  }
}

export function toDetail(row: GoalRow, userId: string, now: Date = new Date()) {
  return {
    ...toSummary(row, userId, now),
    outcomeStatement: row.outcome_statement,
    successDefinition: row.success_definition,
    motivation: row.motivation,
    reviewFrequency: row.review_frequency,
    lastReviewedAt: row.last_reviewed_at,
    keyResults: (row.goal_key_results ?? []).map((kr) => ({
      id: kr.id,
      title: kr.title,
      targetValue: kr.target_value,
      currentValue: kr.current_value,
      unit: kr.unit,
    })),
  }
}

/** One line a client without structured output can still answer from. */
export function describeGoalProgress(goal: ReturnType<typeof toSummary>): string {
  const { total, completed } = goal.taskCounts
  const tasks =
    total === 0
      ? "no tasks yet"
      : `${completed}/${total} tasks done (${goal.taskProgress.percent}%)`
  const deadline =
    goal.deadline.daysRemaining == null
      ? goal.deadline.state === "completed"
        ? "completed"
        : "no deadline"
      : goal.deadline.daysRemaining < 0
        ? `overdue by ${-goal.deadline.daysRemaining}d`
        : `${goal.deadline.daysRemaining}d left`
  return `${goal.title} — ${goal.lifecycle}, ${tasks}, ${deadline}`
}

export function registerGoalTools(server: McpServer, ctx: McpContext): void {
  server.registerTool(
    "list_goals",
    {
      title: "List goals",
      description:
        "List the signed-in user's goals, newest first. Each goal reports three separate things: lifecycle " +
        "(active, completed or archived — the owner's decision), taskProgress (tasks done, with a percent) " +
        "and deadline (on_track, at_risk, overdue, …). All tasks done does not mean the goal is completed. " +
        "healthStatus is one derived label for the same facts. Includes goals shared with the user (flagged " +
        "isOwner: false) — never presents a shared goal as owned. Use this before get_goal or get_goal_tasks " +
        "to find a goal's id.",
      inputSchema: z.object({
        status: z.enum(["active", "completed", "archived", "all"]).default("active"),
        limit: z.number().int().min(1).max(50).default(20),
      }),
      outputSchema: z.object({
        goals: z.array(goalSummarySchema),
        total: z.number(),
        truncated: z.boolean(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    instrumentedTool(ctx, "read", "list_goals", async ({ status, limit }) => {
      let query = ctx.db
        .from("goals")
        .select(GOAL_SELECT, { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(limit)
      if (status !== "all") query = query.eq("status", status)
      const { data, error, count } = await query
      if (error) throw new Error("Could not load goals.")

      const now = new Date()
      const goals = ((data ?? []) as GoalRow[]).map((row) => toSummary(row, ctx.userId, now))
      const total = count ?? goals.length
      const truncated = total > goals.length
      const header = `${total} goal${total === 1 ? "" : "s"}${truncated ? ` (showing ${goals.length})` : ""}.`
      return {
        content: [
          {
            type: "text" as const,
            text: [header, ...goals.map(describeGoalProgress)].join("\n"),
          },
        ],
        structuredContent: { goals, total, truncated },
      }
    }),
  )

  server.registerTool(
    "get_goal",
    {
      title: "Get goal details",
      description:
        "Full detail for one goal by id, including its key results. Obtain the id from list_goals first — " +
        "never guess one. Returns an error if the goal doesn't exist or isn't visible to the signed-in user; " +
        "the two cases are indistinguishable by design.",
      inputSchema: z.object({ goalId: uuidSchema }),
      outputSchema: z.object({ goal: goalDetailSchema }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    instrumentedTool(ctx, "read", "get_goal", async ({ goalId }) => {
      const { data, error } = await ctx.db
        .from("goals")
        .select(GOAL_SELECT)
        .eq("id", goalId)
        .maybeSingle()
      if (error) throw new Error("Could not load the goal.")
      if (!data) {
        return {
          isError: true,
          content: [{ type: "text" as const, text: "No goal found with that id." }],
        }
      }

      const goal = toDetail(data as GoalRow, ctx.userId)
      return {
        content: [
          {
            type: "text" as const,
            text: `${describeGoalProgress(goal)}${goal.isOwner ? "" : " (shared with you)"}`,
          },
        ],
        structuredContent: { goal },
      }
    }),
  )
}
