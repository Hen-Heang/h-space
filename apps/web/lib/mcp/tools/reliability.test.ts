import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { computeListGoalHealth } from "@/lib/goal-health"
import { goalTaskProgress } from "@/lib/home-dashboard"
import type { Goal } from "@/lib/goals"
import { registerReadTools } from "./index"
import { goalDetailSchema, goalSummarySchema, toSummary, type GoalRow } from "./goals"
import { captureRegisteredTools, fakeContext, fakeDb, fakeQuery } from "./test-support"

// Hengo V2 MCP regression cases (docs/hengo-v2/regression-test-report.md at the
// repo root). Fake Supabase, synthetic rows, fixed clock: 10:00 on Saturday
// 26 Dec 2026 in Seoul.
const NOW = new Date("2026-12-26T01:00:00.000Z")

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
})

const doneTasks = (completed: number, total: number) =>
  Array.from({ length: total }, (_, i) => ({ id: `t${i}`, completed: i < completed }))

/** A goal row exactly as the database returns it: health_status never written. */
const goalRow = (overrides: Partial<GoalRow> = {}): GoalRow => ({
  id: "11111111-1111-1111-1111-111111111111",
  title: "Ship the side project",
  description: "",
  status: "active",
  target_date: null,
  created_at: "2026-09-01T00:00:00.000Z",
  metadata: {},
  health_status: "not_started",
  health_reason: null,
  outcome_statement: null,
  success_definition: null,
  motivation: null,
  review_frequency: null,
  last_reviewed_at: null,
  user_id: "user-1",
  goal_stars: [],
  tasks: [],
  goal_key_results: [],
  ...overrides,
})

/** The same goal as the browser holds it (lib/api/goals.ts's enrichGoal). */
const asUiGoal = (row: GoalRow): Goal => {
  const tasks = row.tasks ?? []
  const completed = tasks.filter((t) => t.completed).length
  return {
    ...row,
    status: row.status ?? "active",
    updated_at: row.created_at,
    outcome_progress: 0,
    taskCounts: { total: tasks.length, completed, incomplete: tasks.length - completed },
    keyResults: row.goal_key_results ?? [],
  } as unknown as Goal
}

async function listGoals(rows: GoalRow[]) {
  const { fakeServer, tools } = captureRegisteredTools()
  registerReadTools(
    fakeServer,
    fakeContext(fakeDb({ goals: fakeQuery({ data: rows, error: null, count: rows.length }) })),
  )
  const result = await tools.get("list_goals")!.handler({ status: "active", limit: 20 })
  return result
}

describe("M04 / M05: list_goals reports derived status, never the stored default", () => {
  // The shapes seen in production, with synthetic titles: completed tasks
  // beside health "not_started".
  const cases: [string, number, number, string][] = [
    ["1 of 14 done", 1, 14, "in_progress"],
    ["1 of 1 done", 1, 1, "all_done"],
    ["25 of 25 done", 25, 25, "all_done"],
    ["46 of 46 done", 46, 46, "all_done"],
  ]

  it.each(cases)("%s is not not_started", async (_label, completed, total, state) => {
    const result = await listGoals([goalRow({ tasks: doneTasks(completed, total) })])
    const [goal] = (result.structuredContent as { goals: ReturnType<typeof toSummary>[] }).goals
    expect(goal.taskCounts).toEqual({ total, completed, incomplete: total - completed })
    expect(goal.taskProgress.state).toBe(state)
    expect(goal.healthStatus).not.toBe("not_started")
    expect(goal.healthStatus).toBe("on_track")
    expect(goal.lifecycle).toBe("active")
  })

  it("keeps not_started for a goal with no tasks or none done", async () => {
    const result = await listGoals([
      goalRow({ id: "a" }),
      goalRow({ id: "b", tasks: doneTasks(0, 10) }),
    ])
    const goals = (result.structuredContent as { goals: ReturnType<typeof toSummary>[] }).goals
    expect(goals.map((g) => g.healthStatus)).toEqual(["not_started", "not_started"])
    expect(goals.map((g) => g.taskProgress.state)).toEqual(["no_tasks", "not_started"])
    expect(goals[0].taskProgress.percent).toBeNull()
  })

  it("never marks a goal completed because its tasks are", async () => {
    const result = await listGoals([goalRow({ tasks: doneTasks(76, 76) })])
    const [goal] = (result.structuredContent as { goals: ReturnType<typeof toSummary>[] }).goals
    expect(goal.status).toBe("active")
    expect(goal.lifecycle).toBe("active")
    expect(goal.healthStatus).toBe("on_track")
    expect(goal.healthReason).toMatch(/mark the goal complete once its outcome is reached/)
  })

  it("puts the numbers in the text for clients without structured output", async () => {
    const result = await listGoals([
      goalRow({ tasks: doneTasks(1, 14), target_date: "2027-02-28" }),
    ])
    expect(result.content[0].text).toContain("1/14 tasks done (7%)")
    expect(result.content[0].text).toContain("64d left")
  })
})

describe("G17: the UI and MCP agree", () => {
  const rows: GoalRow[] = [
    goalRow({ id: "no-tasks" }),
    goalRow({ id: "untouched", tasks: doneTasks(0, 10) }),
    goalRow({ id: "started", tasks: doneTasks(1, 14), target_date: "2027-02-28" }),
    goalRow({
      id: "behind",
      tasks: doneTasks(1, 14),
      target_date: "2027-01-10",
      metadata: { start_date: "2026-09-01" },
    }),
    goalRow({ id: "all-done", tasks: doneTasks(25, 25) }),
    goalRow({ id: "overdue", tasks: doneTasks(5, 10), target_date: "2026-12-20" }),
    goalRow({ id: "done-late", tasks: doneTasks(5, 5), target_date: "2026-12-20" }),
    goalRow({ id: "closed", status: "completed", tasks: doneTasks(2, 9) }),
    // Saved by the web form: local midnight in Seoul on 26 Dec — due today.
    goalRow({ id: "form-date", tasks: doneTasks(9, 10), target_date: "2026-12-25T15:00:00.000Z" }),
  ]

  it.each(rows.map((row) => [row.id, row] as const))("%s", (_id, row) => {
    const mcp = toSummary(row, "user-1", NOW)
    const ui = asUiGoal(row)
    const uiHealth = computeListGoalHealth(ui, NOW)
    const uiProgress = goalTaskProgress(ui)

    expect(mcp.healthStatus).toBe(uiHealth.status)
    expect(mcp.healthReason).toBe(uiHealth.reason)
    expect(mcp.taskCounts.total).toBe(ui.taskCounts!.total)
    expect(mcp.taskCounts.completed).toBe(ui.taskCounts!.completed)
    expect(mcp.taskProgress.percent).toBe(uiProgress?.pct ?? null)
  })

  it("covers every health answer the rules can give for a task-only goal", () => {
    expect(rows.map((row) => toSummary(row, "user-1", NOW).healthStatus)).toEqual([
      "not_started",
      "not_started",
      "at_risk", // 7% done with 64% of the time gone
      "at_risk",
      "on_track",
      "at_risk",
      "attention",
      "completed",
      "on_track",
    ])
  })

  it("reads overdue on the Seoul calendar (M16)", () => {
    const row = goalRow({ tasks: doneTasks(5, 10), target_date: "2026-12-26" })
    // 23:30 on the 26th in Seoul: due today.
    expect(toSummary(row, "user-1", new Date("2026-12-26T14:30:00.000Z")).deadline).toMatchObject({
      daysRemaining: 0,
    })
    // 00:30 on the 27th in Seoul, still the 26th in UTC: overdue.
    expect(toSummary(row, "user-1", new Date("2026-12-26T15:30:00.000Z")).deadline).toEqual({
      state: "overdue",
      daysRemaining: -1,
    })
  })
})

describe("M15: existing response shape is preserved", () => {
  it("keeps every 0.2.0 field with its type, and the additions validate", () => {
    const summary = toSummary(goalRow({ tasks: doneTasks(1, 2) }), "user-1", NOW)
    for (const key of [
      "id",
      "title",
      "description",
      "status",
      "targetDate",
      "healthStatus",
      "isOwner",
      "isStarred",
      "taskCounts",
    ]) {
      expect(summary).toHaveProperty(key)
    }
    expect(typeof summary.healthStatus).toBe("string")
    expect(goalSummarySchema.safeParse(summary).success).toBe(true)
  })

  it("accepts a 0.2.0-shaped payload without the new fields", () => {
    const legacy = {
      id: "g",
      title: "t",
      description: "",
      status: "active",
      targetDate: null,
      healthStatus: "not_started",
      isOwner: true,
      isStarred: false,
      taskCounts: { total: 0, completed: 0, incomplete: 0 },
    }
    expect(goalSummarySchema.safeParse(legacy).success).toBe(true)
    expect(
      goalDetailSchema.safeParse({
        ...legacy,
        outcomeStatement: null,
        successDefinition: null,
        motivation: null,
        reviewFrequency: null,
        healthReason: null,
        lastReviewedAt: null,
        keyResults: [],
      }).success,
    ).toBe(true)
  })
})

describe("M06: get_weekly_progress", () => {
  async function weekly(
    activity: { feature: string; duration_ms: number | null; created_at: string }[],
    counts: { reviews?: number; tasks?: number } = {},
  ) {
    const { fakeServer, tools } = captureRegisteredTools()
    registerReadTools(
      fakeServer,
      fakeContext(
        fakeDb({
          kori_activity_log: fakeQuery({ data: activity, error: null }),
          kori_skill_events: fakeQuery({ data: null, error: null, count: counts.reviews ?? 0 }),
          tasks: fakeQuery({ data: null, error: null, count: counts.tasks ?? 0 }),
        }),
      ),
    )
    const result = await tools.get("get_weekly_progress")!.handler({ weeksAgo: 0 })
    return result
  }

  type Weekly = {
    from: string
    to: string
    totalMinutes: number
    learningMinutes: number
    practiceDays: number
    vocabReviews: number
    correctionReviews: number
    tasksCompleted: number
    timeTracking: string
    note: string
    days: { date: string; day: string; minutes: number; learningMinutes: number }[]
  }

  it("covers seven Seoul days ending today, oldest first, with weekdays", async () => {
    const data = (await weekly([])).structuredContent as Weekly
    expect(data.from).toBe("2026-12-20")
    expect(data.to).toBe("2026-12-26")
    expect(data.days.map((d) => d.day)).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
  })

  it("says so when there was no activity at all", async () => {
    const data = (await weekly([])).structuredContent as Weekly
    expect(data.learningMinutes).toBe(0)
    expect(data.practiceDays).toBe(0)
    expect(data.timeTracking).toBe("none")
  })

  it("does not report practice without recorded time as no practice", async () => {
    const result = await weekly(
      [
        { feature: "vocab", duration_ms: 0, created_at: "2026-12-24T02:00:00.000Z" },
        { feature: "vocab", duration_ms: 0, created_at: "2026-12-25T02:00:00.000Z" },
      ],
      { reviews: 12 },
    )
    const data = result.structuredContent as Weekly
    expect(data.learningMinutes).toBe(0)
    expect(data.practiceDays).toBe(2)
    expect(data.vocabReviews).toBe(12)
    expect(data.timeTracking).toBe("untimed")
    expect(data.note).toMatch(/untracked time, not no practice/)
    expect(result.content[0].text).toMatch(/2 of 7 days/)
  })

  it("keeps totalMinutes as all timed features and reports learning minutes apart", async () => {
    const data = (
      await weekly(
        [
          { feature: "vocab", duration_ms: 600_000, created_at: "2026-12-25T02:00:00.000Z" },
          { feature: "inbox", duration_ms: 1_200_000, created_at: "2026-12-25T03:00:00.000Z" },
        ],
        { tasks: 4 },
      )
    ).structuredContent as Weekly
    expect(data.totalMinutes).toBe(30)
    expect(data.learningMinutes).toBe(10)
    expect(data.tasksCompleted).toBe(4)
    expect(data.timeTracking).toBe("timed")
    expect(data.days.find((d) => d.date === "2026-12-25")).toMatchObject({
      minutes: 30,
      learningMinutes: 10,
    })
  })

  it("M13: hides the database error behind a reference id", async () => {
    const { fakeServer, tools } = captureRegisteredTools()
    registerReadTools(
      fakeServer,
      fakeContext(
        fakeDb({
          kori_activity_log: fakeQuery({
            data: null,
            error: { message: 'relation "kori_activity_log" does not exist' },
          }),
        }),
      ),
    )
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const result = await tools.get("get_weekly_progress")!.handler({ weeksAgo: 0 })
    error.mockRestore()
    expect(result.isError).toBe(true)
    expect(result.content[0].text).not.toMatch(/kori_|relation|exist/)
    expect(result.content[0].text).toMatch(/reference: req-1/)
  })
})

describe("M07: get_learning_progress", () => {
  it("offers one manageable sitting next to the whole backlog", async () => {
    const { fakeServer, tools } = captureRegisteredTools()
    registerReadTools(
      fakeServer,
      fakeContext(
        fakeDb({
          kori_activity_log: fakeQuery({
            data: [{ created_at: "2026-12-26T00:30:00.000Z" }],
            error: null,
          }),
          kori_vocab_cards: fakeQuery({ data: null, error: null, count: 1810 }),
          kori_corrections: fakeQuery({ data: null, error: null, count: 42 }),
        }),
      ),
    )
    const result = await tools.get("get_learning_progress")!.handler({})
    const data = result.structuredContent as {
      dueVocabCount: number
      dueCorrectionsCount: number
      todaySession: { vocab: number; corrections: number }
      streakDays: number
      activityToday: boolean
    }
    // The stored backlog is reported as it is…
    expect(data.dueVocabCount).toBe(1810)
    expect(data.dueCorrectionsCount).toBe(42)
    // …and today's sitting is capped.
    expect(data.todaySession).toEqual({ vocab: 10, corrections: 3 })
    expect(data.activityToday).toBe(true)
    expect(data.streakDays).toBe(1)
    expect(result.content[0].text).toMatch(/Today's practice: 10 words and 3 corrections/)
  })
})

describe("M03: get_today_overview", () => {
  it("reports overdue open tasks beside today's", async () => {
    const { fakeServer, tools } = captureRegisteredTools()
    registerReadTools(
      fakeServer,
      fakeContext(
        fakeDb({
          tasks: fakeQuery({ data: [], error: null, count: 3 }),
          goals: fakeQuery({ data: null, error: null, count: 2 }),
        }),
      ),
    )
    const result = await tools.get("get_today_overview")!.handler({ limit: 20 })
    const data = result.structuredContent as {
      today: string
      activeGoalCount: number
      overdueTaskCount: number
    }
    expect(data.today).toBe("2026-12-26")
    expect(data.activeGoalCount).toBe(2)
    expect(data.overdueTaskCount).toBe(3)
  })
})
