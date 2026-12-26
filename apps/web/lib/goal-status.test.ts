import { describe, expect, it } from "vitest"

import type { GoalKeyResult } from "@/lib/goal-key-results"
import { goalDateKey, daysBetweenDateKeys } from "@/lib/goal-dates"
import {
  describeDeadline,
  describeTaskProgress,
  formatDateKey,
  goalLifecycle,
  goalTaskProgressFor,
  summarizeGoalStatus,
  type GoalStatusSource,
} from "@/lib/goal-status"

// The regression cases from docs/hengo-v2/regression-test-report.md (G01–G16).
// Every fixture is synthetic.

const TODAY = "2026-12-26"

const goal = (overrides: Partial<GoalStatusSource> = {}): GoalStatusSource => ({
  status: "active",
  target_date: null,
  created_at: "2026-09-01T00:00:00.000Z",
  metadata: {},
  taskCounts: { total: 0, completed: 0 },
  keyResults: [],
  ...overrides,
})

const tasks = (completed: number, total: number) => ({ total, completed })

const status = (overrides: Partial<GoalStatusSource> = {}, todayYmd = TODAY) =>
  summarizeGoalStatus(goal(overrides), { todayYmd })

describe("task progress", () => {
  it("G01: a goal with no tasks has no percentage and reads 'not started'", () => {
    const s = status()
    expect(s.taskProgress).toEqual({
      state: "no_tasks",
      total: 0,
      completed: 0,
      incomplete: 0,
      percent: null,
    })
    expect(s.health.status).toBe("not_started")
  })

  it("G02: 0 of 10 is not started, at 0%", () => {
    const s = status({ taskCounts: tasks(0, 10) })
    expect(s.taskProgress.state).toBe("not_started")
    expect(s.taskProgress.percent).toBe(0)
    expect(s.health.status).toBe("not_started")
  })

  it("G03: 1 of 14 is in progress at 7% — never not_started", () => {
    const s = status({ taskCounts: tasks(1, 14) })
    expect(s.taskProgress).toMatchObject({ state: "in_progress", percent: 7, incomplete: 13 })
    expect(s.health.status).not.toBe("not_started")
    expect(s.health.status).toBe("on_track")
  })

  it("G04: 5 of 10 is in progress at 50%", () => {
    expect(status({ taskCounts: tasks(5, 10) }).taskProgress).toMatchObject({
      state: "in_progress",
      percent: 50,
    })
  })

  it("G05: 10 of 10 is all done at 100%, and the goal is still active", () => {
    const s = status({ taskCounts: tasks(10, 10) })
    expect(s.taskProgress).toMatchObject({ state: "all_done", percent: 100, incomplete: 0 })
    expect(s.lifecycle).toBe("active")
    expect(s.health.status).toBe("on_track")
  })

  it("G06: an ongoing goal stays active when its current tasks are all done", () => {
    // e.g. a language goal with no end date: 76 of 76 today, more tomorrow.
    const s = status({ taskCounts: tasks(76, 76), no_duration: true })
    expect(s.lifecycle).toBe("active")
    expect(s.deadline.state).toBe("no_deadline")
    expect(s.health.status).toBe("on_track")
    expect(s.health.status).not.toBe("completed")
  })

  it("G11/G12: reopening a task or adding one moves the percentage", () => {
    expect(status({ taskCounts: tasks(10, 10) }).taskProgress.percent).toBe(100)
    expect(status({ taskCounts: tasks(9, 10) }).taskProgress).toMatchObject({
      state: "in_progress",
      percent: 90,
    })
    expect(status({ taskCounts: tasks(10, 11) }).taskProgress).toMatchObject({
      state: "in_progress",
      percent: 91,
    })
  })

  it("G13/G15: every task row counts once — the model has no archived tasks or subtasks", () => {
    // A deleted task is simply gone from the counts.
    expect(goalTaskProgressFor(tasks(3, 4)).percent).toBe(75)
    expect(goalTaskProgressFor(tasks(3, 3)).percent).toBe(100)
  })

  it("G14: a blocked task is an open task", () => {
    // Blocked is a status of an incomplete task, so it counts in the total only.
    expect(goalTaskProgressFor(tasks(2, 3))).toMatchObject({ state: "in_progress", incomplete: 1 })
  })

  it("keeps the percentage between 0 and 100 whatever the counts say", () => {
    expect(goalTaskProgressFor({ total: 3, completed: 9 }).percent).toBe(100)
    expect(goalTaskProgressFor({ total: 3, completed: -2 }).percent).toBe(0)
    expect(goalTaskProgressFor({ total: -1, completed: 0 }).percent).toBeNull()
    expect(goalTaskProgressFor(null).state).toBe("no_tasks")
  })
})

describe("lifecycle", () => {
  it("G07: a goal marked complete is complete, whatever its tasks say", () => {
    const s = status({ status: "completed", taskCounts: tasks(2, 9), target_date: "2026-01-01" })
    expect(s.lifecycle).toBe("completed")
    expect(s.deadline.state).toBe("completed")
    expect(s.health.status).toBe("completed")
    // Task progress still reports the facts.
    expect(s.taskProgress.percent).toBe(22)
  })

  it("G08: an archived goal is archived and no longer measured against its date", () => {
    const s = status({ status: "archived", taskCounts: tasks(1, 4), target_date: "2026-01-01" })
    expect(s.lifecycle).toBe("archived")
    expect(s.deadline.state).toBe("no_deadline")
  })

  it("treats an unknown or missing status as active", () => {
    expect(goalLifecycle(null)).toBe("active")
    expect(goalLifecycle("paused")).toBe("active")
  })
})

describe("deadline", () => {
  it("G09: a passed deadline is overdue, with the days counted", () => {
    const s = status({ target_date: "2026-12-20", taskCounts: tasks(5, 10) })
    expect(s.deadline).toEqual({ state: "overdue", targetDate: "2026-12-20", daysRemaining: -6 })
    expect(s.health.status).toBe("at_risk")
  })

  it("G10: no target date means no deadline, not 'on track'", () => {
    const s = status({ taskCounts: tasks(5, 10) })
    expect(s.deadline).toEqual({ state: "no_deadline", targetDate: null, daysRemaining: null })
  })

  it("a deadline today is not overdue", () => {
    const s = status({ target_date: TODAY, taskCounts: tasks(9, 10) })
    expect(s.deadline.daysRemaining).toBe(0)
    expect(s.deadline.state).not.toBe("overdue")
  })

  it("says on_track or at_risk only with evidence", () => {
    // Sep 1 -> Feb 28 is 180 days; Dec 26 is day 116 (64% of the time gone).
    const window = { target_date: "2027-02-28", metadata: { start_date: "2026-09-01" } }
    expect(status({ ...window, taskCounts: tasks(7, 10) }).deadline.state).toBe("on_track")
    expect(status({ ...window, taskCounts: tasks(1, 14) }).deadline.state).toBe("at_risk")
    // No tasks and no key results: nothing to judge the pace by.
    expect(status(window).deadline.state).toBe("upcoming")
  })

  it("measures pace by key results when the goal has them", () => {
    const kr = {
      metric_type: "number",
      baseline_value: 0,
      current_value: 70,
      target_value: 100,
      weight: 1,
      status: "active",
    } as GoalKeyResult
    const s = status({
      target_date: "2027-02-28",
      metadata: { start_date: "2026-09-01" },
      // Tasks are far behind, but the outcome is on pace.
      taskCounts: tasks(1, 14),
      keyResults: [kr],
    })
    expect(s.outcomePercent).toBe(70)
    expect(s.deadline.state).toBe("on_track")
  })
})

describe("G16: date boundary in Asia/Seoul", () => {
  it("rolls a deadline over at midnight in Seoul, not midnight UTC", () => {
    const g = goal({ target_date: "2027-02-28", taskCounts: tasks(5, 10) })
    // 23:30 on Feb 28 in Seoul.
    const before = summarizeGoalStatus(g, { now: new Date("2027-02-28T14:30:00.000Z") })
    expect(before.deadline).toMatchObject({ daysRemaining: 0 })
    expect(before.deadline.state).not.toBe("overdue")
    // 00:30 on Mar 1 in Seoul — still Feb 28 in UTC.
    const after = summarizeGoalStatus(g, { now: new Date("2027-02-28T15:30:00.000Z") })
    expect(after.deadline).toMatchObject({ state: "overdue", daysRemaining: -1 })
  })

  it("reads a date the web form saved (local midnight) and one MCP saved (date only) as the same day", () => {
    expect(goalDateKey("2027-02-27T15:00:00.000Z")).toBe("2027-02-28")
    expect(goalDateKey("2027-02-28")).toBe("2027-02-28")
    expect(goalDateKey("2027-02-28T00:00:00+00:00")).toBe("2027-02-28")
    expect(goalDateKey(null)).toBeNull()
    expect(goalDateKey("not a date")).toBeNull()
  })

  it("counts whole civil days across a month and a year end", () => {
    expect(daysBetweenDateKeys("2026-12-26", "2027-02-28")).toBe(64)
    expect(daysBetweenDateKeys("2026-12-31", "2027-01-01")).toBe(1)
    expect(daysBetweenDateKeys("2027-03-01", "2027-02-28")).toBe(-1)
  })
})

describe("wording", () => {
  it("describes a deadline without judging the pace", () => {
    expect(describeDeadline(status({ target_date: "2027-02-28" }).deadline)).toBe(
      "Due Feb 28, 2027 · 64 days left",
    )
    expect(describeDeadline(status({ target_date: "2026-12-27" }).deadline)).toBe(
      "Due Dec 27, 2026 · 1 day left",
    )
    expect(describeDeadline(status({ target_date: TODAY }).deadline)).toBe("Due today")
    expect(describeDeadline(status({ target_date: "2026-12-25" }).deadline)).toBe(
      "1 day overdue · was due Dec 25, 2026",
    )
    expect(describeDeadline(status().deadline)).toBe("No deadline")
    expect(describeDeadline(status({ status: "completed" }).deadline)).toBe("Completed")
  })

  it("describes task progress, and never a percentage of nothing", () => {
    expect(describeTaskProgress(status().taskProgress)).toBe("No tasks yet")
    expect(describeTaskProgress(status({ taskCounts: tasks(1, 1) }).taskProgress)).toBe(
      "1 of 1 task done",
    )
    expect(describeTaskProgress(status({ taskCounts: tasks(3, 14) }).taskProgress)).toBe(
      "3 of 14 tasks done",
    )
  })

  it("formats a date key as the same day everywhere", () => {
    expect(formatDateKey("2027-01-01")).toBe("Jan 1, 2027")
  })
})
