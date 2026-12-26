/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { Goal } from "@/lib/goals"
import { summarizeWeekActivity, weekWindow, type ActivityLogRow } from "@/lib/insights"
import type { Task } from "@/lib/tasks"

// Home's three new sections (Hengo V2) in each state: loading, failed, empty
// and populated. Synthetic data; fixed clock — 10:00 on 26 Dec 2026 in Seoul.
const NOW = new Date("2026-12-26T01:00:00.000Z")

const goalsQuery = vi.hoisted(() => ({
  current: { data: undefined as unknown, isPending: false, isError: false, refetch: () => {} },
}))
const learning = vi.hoisted(() => ({
  vocab: { dueCount: 0, loading: false, known: true },
  corrections: { dueCount: 0, loading: false, known: true },
  queue: { todayCount: 0, catchUpCount: 0, capReached: false, cap: 10, reviewedToday: 0 },
}))
const week = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))

vi.mock("@tanstack/react-query", () => ({ useQuery: () => goalsQuery.current }))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "u" }))
vi.mock("@/lib/api", () => ({ goalsApi: { list: vi.fn() } }))
vi.mock("@/hooks/useGoals", () => ({ goalsQueryKey: (id: string) => ["goals", id] }))
vi.mock("@/hooks/useVocab", () => ({ useVocabDueCount: () => learning.vocab }))
vi.mock("@/hooks/useVocabQueue", () => ({ useVocabQueue: () => learning.queue }))
vi.mock("@/hooks/useInsights", () => ({
  useCorrectionsDueCount: () => learning.corrections,
  useWeekInsights: () => week.current,
}))

import { FocusGoalCard } from "./FocusGoalCard"
import { LearningCard } from "./LearningCard"
import { WeekSummary } from "./WeekSummary"

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const task = (id: string, title: string, extra: Partial<Task> = {}): Task =>
  ({
    id,
    title,
    description: "",
    completed: false,
    status: "scheduled",
    start_date: null,
    end_date: null,
    ...extra,
  }) as Task

const goal = (overrides: Partial<Goal>): Goal =>
  ({
    id: "g1",
    title: "Ship the side project",
    status: "active",
    created_at: "2026-09-01T00:00:00Z",
    target_date: null,
    metadata: {},
    tasks: [],
    keyResults: [],
    taskCounts: { total: 0, completed: 0, incomplete: 0 },
    ...overrides,
  }) as unknown as Goal

const setGoals = (data: Goal[] | undefined, state: Partial<typeof goalsQuery.current> = {}) => {
  goalsQuery.current = { data, isPending: false, isError: false, refetch: () => {}, ...state }
}

describe("FocusGoalCard", () => {
  it("shows the focus goal: title, progress, date, next task and Continue", () => {
    setGoals([
      goal({
        id: "g1",
        isStarred: true,
        target_date: "2027-02-28",
        taskCounts: { total: 14, completed: 1, incomplete: 13 },
        tasks: [
          task("t-done", "Set up the repo", { completed: true, status: "completed" }),
          task("t-next", "Write the import screen", { end_date: "2026-12-28T10:00:00Z" }),
        ],
      }),
      goal({ id: "g2", title: "Another goal" }),
    ])
    render(<FocusGoalCard />)

    expect(screen.getByRole("heading", { name: /Ship the side project/ })).toBeTruthy()
    expect(screen.getByText("1 of 14 tasks done")).toBeTruthy()
    expect(screen.getByText("7%")).toBeTruthy()
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("7")
    expect(screen.getByText("Due Feb 28, 2027 · 64 days left")).toBeTruthy()
    expect(screen.getByText("Write the import screen")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Continue/ }).getAttribute("href")).toBe(
      "/goals/g1/tasks?task=t-next",
    )
    // Only one goal is shown.
    expect(screen.queryByText("Another goal")).toBeNull()
  })

  it("has no percentage or bar for a goal without tasks", () => {
    setGoals([goal({})])
    render(<FocusGoalCard />)
    expect(screen.getByText("No tasks yet")).toBeTruthy()
    expect(screen.queryByRole("progressbar")).toBeNull()
    expect(screen.queryByText(/%/)).toBeNull()
    expect(screen.getByText("No deadline")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Open goal/ }).getAttribute("href")).toBe("/goals/g1")
  })

  it("does not call a goal complete because its tasks are", () => {
    setGoals([
      goal({
        taskCounts: { total: 2, completed: 2, incomplete: 0 },
        tasks: [
          task("a", "One", { completed: true, status: "completed" }),
          task("b", "Two", { completed: true, status: "completed" }),
        ],
      }),
    ])
    render(<FocusGoalCard />)
    expect(screen.getByText("2 of 2 tasks done")).toBeTruthy()
    expect(screen.getByText(/Add the next step, or mark the goal complete/)).toBeTruthy()
    expect(screen.queryByText("Completed")).toBeNull()
  })

  it("never offers a blocked task as the next step", () => {
    setGoals([
      goal({
        taskCounts: { total: 1, completed: 0, incomplete: 1 },
        tasks: [task("b", "Waiting on a reply", { status: "blocked" })],
      }),
    ])
    render(<FocusGoalCard />)
    expect(screen.queryByText("Waiting on a reply")).toBeNull()
    expect(screen.getByText(/open tasks are blocked/)).toBeTruthy()
  })

  it("skips completed and archived goals, and invites a first goal when none is active", () => {
    setGoals([goal({ status: "completed" }), goal({ id: "g2", status: "archived" })])
    render(<FocusGoalCard />)
    expect(screen.getByText("No active goal yet")).toBeTruthy()
    expect(screen.getByRole("link", { name: "Create a goal" }).getAttribute("href")).toBe(
      "/goals/create",
    )
  })

  it("shows a skeleton while loading and an alert with a retry on failure", () => {
    setGoals(undefined, { isPending: true })
    const { container, unmount } = render(<FocusGoalCard />)
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy()
    expect(screen.queryByText("No active goal yet")).toBeNull()
    unmount()

    setGoals(undefined, { isError: true })
    render(<FocusGoalCard />)
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load your goals.")
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy()
  })
})

describe("LearningCard", () => {
  beforeEach(() => {
    learning.vocab = { dueCount: 0, loading: false, known: true }
    learning.corrections = { dueCount: 0, loading: false, known: true }
    learning.queue = {
      todayCount: 0,
      catchUpCount: 0,
      capReached: false,
      cap: 10,
      reviewedToday: 0,
    }
  })

  it("shows one sitting, not the backlog", () => {
    learning.vocab = { dueCount: 1810, loading: false, known: true }
    learning.queue = { ...learning.queue, todayCount: 10, catchUpCount: 1800 }
    learning.corrections = { dueCount: 42, loading: false, known: true }
    render(<LearningCard />)

    expect(screen.getByText("10 words · 3 corrections · 1 speaking practice")).toBeTruthy()
    // The backlog is mentioned once, as something that can wait.
    expect(screen.getByText(/1,800 more words are due and can wait/)).toBeTruthy()
    expect(screen.queryByText(/1,810/)).toBeNull()
    expect(screen.getByRole("link", { name: /Start practice/ }).getAttribute("href")).toBe("/learn")
  })

  it("shows the real numbers when fewer are due than the caps", () => {
    learning.vocab = { dueCount: 4, loading: false, known: true }
    learning.queue = { ...learning.queue, todayCount: 4 }
    learning.corrections = { dueCount: 1, loading: false, known: true }
    render(<LearningCard />)
    expect(screen.getByText("4 words · 1 correction · 1 speaking practice")).toBeTruthy()
  })

  it("says so when nothing is due", () => {
    render(<LearningCard />)
    expect(screen.getByText(/Nothing due/)).toBeTruthy()
    expect(screen.queryByText(/0 words/)).toBeNull()
  })

  it("never shows a failed count as zero", () => {
    learning.vocab = { dueCount: 0, loading: false, known: false }
    learning.corrections = { dueCount: 0, loading: false, known: false }
    render(<LearningCard />)
    expect(screen.getByText(/Couldn't load what's due/)).toBeTruthy()
    expect(screen.queryByText(/Nothing due/)).toBeNull()
    expect(screen.getByRole("link", { name: /Start practice/ })).toBeTruthy()
  })

  it("does not say nothing is due when one count failed and the other is zero", () => {
    learning.vocab = { dueCount: 0, loading: false, known: false }
    learning.corrections = { dueCount: 0, loading: false, known: true }
    render(<LearningCard />)
    expect(screen.queryByText(/Nothing due/)).toBeNull()
    expect(screen.getByText(/Couldn't load everything that's due/)).toBeTruthy()
    expect(screen.getByText("1 speaking practice")).toBeTruthy()
  })

  it("shows a skeleton while counting", () => {
    learning.vocab = { dueCount: 0, loading: true, known: false }
    const { container } = render(<LearningCard />)
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy()
    expect(screen.queryByText(/Nothing due/)).toBeNull()
  })
})

describe("WeekSummary", () => {
  const window = weekWindow(NOW)
  const weekOf = (rows: ActivityLogRow[], tasksByGoal: [string, number][] = [], extra = {}) => {
    const activity = summarizeWeekActivity(rows, window)
    const byGoal = new Map(tasksByGoal)
    return {
      window,
      activity,
      timeEvidence:
        activity.timedLearningRows > 0
          ? "timed"
          : activity.untimedLearningRows > 0
            ? "untimed"
            : "none",
      tasks: { total: [...byGoal.values()].reduce((a, b) => a + b, 0), byGoal, withoutGoal: 0 },
      vocabReviews: 0,
      correctionReviews: 0,
      loading: false,
      error: false,
      known: true,
      refetch: () => {},
      ...extra,
    }
  }
  const stat = (label: string) => screen.getByText(label).parentElement!.textContent

  it("shows the week's four numbers and links to Insights", () => {
    week.current = weekOf(
      [
        { feature: "vocab", duration_ms: 25 * 60_000, created_at: "2026-12-24T02:00:00.000Z" },
        { feature: "practice", duration_ms: 50 * 60_000, created_at: "2026-12-25T02:00:00.000Z" },
      ],
      [
        ["g1", 3],
        ["g2", 1],
      ],
    )
    render(<WeekSummary />)
    expect(stat("Tasks completed")).toContain("4")
    expect(stat("Learning time")).toContain("1h 15m")
    expect(stat("Korean practice")).toContain("2 of 7 days")
    expect(stat("Goals moved")).toContain("2")
    expect(screen.getByRole("link", { name: "Insights" }).getAttribute("href")).toBe("/insights")
  })

  it("shows real zeros for a quiet week", () => {
    week.current = weekOf([])
    render(<WeekSummary />)
    expect(stat("Tasks completed")).toContain("0")
    expect(stat("Learning time")).toContain("0 min")
    expect(stat("Korean practice")).toContain("0 of 7 days")
  })

  it("tells practice without recorded time apart from no practice", () => {
    week.current = weekOf([
      { feature: "vocab", duration_ms: 0, created_at: "2026-12-25T02:00:00.000Z" },
    ])
    render(<WeekSummary />)
    expect(stat("Learning time")).toContain("Not recorded")
    expect(stat("Learning time")).not.toContain("0 min")
    expect(screen.getByText("Practised, time not tracked")).toBeTruthy()
    expect(stat("Korean practice")).toContain("1 of 7 days")
  })

  it("shows skeletons while loading — not zeros", () => {
    week.current = weekOf([], [], { loading: true, known: false })
    const { container } = render(<WeekSummary />)
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy()
    expect(screen.queryByText("Tasks completed")).toBeNull()
  })

  it("says the numbers failed to load — not zeros", () => {
    week.current = weekOf([], [], { error: true, known: false })
    render(<WeekSummary />)
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load this week's numbers.")
    expect(screen.queryByText("Tasks completed")).toBeNull()
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy()
  })
})
