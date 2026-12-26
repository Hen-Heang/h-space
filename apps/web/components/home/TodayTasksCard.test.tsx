/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { Goal } from "@/lib/goals"
import type { Task } from "@/lib/tasks"

import { TodayTasksCard } from "./TodayTasksCard"

const complete = vi.fn()
// The goals cache the suggestions read (same query as the Goals page).
let goals: Goal[] | undefined

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: goals }),
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "u" }))
vi.mock("@/lib/api", () => ({ goalsApi: { list: vi.fn() } }))
vi.mock("@/hooks/useGoals", () => ({ goalsQueryKey: (id: string) => ["goals", id] }))
let state: {
  loading: boolean
  error: string
  tasks: Task[]
  overdueIds: string[]
  hiddenByFilterCount: number
}

vi.mock("@/hooks/useTodaysTasks", () => ({
  useTodaysTasks: () => {
    const pending = state.tasks.filter((t) => !t.completed)
    return {
      loading: state.loading,
      error: state.error,
      totalCount: state.tasks.length,
      hiddenByFilterCount: state.hiddenByFilterCount,
      completeWithUndo: complete,
      groups: {
        overdue: pending.filter((t) => state.overdueIds.includes(t.id)),
        scheduled: [],
        anytime: pending.filter((t) => !state.overdueIds.includes(t.id)),
        completed: state.tasks.filter((t) => t.completed),
        isOverdue: (t: Task) => state.overdueIds.includes(t.id),
      },
    }
  },
}))

function task(id: string, title: string, extra: Partial<Task> = {}): Task {
  return {
    id,
    title,
    description: "",
    completed: false,
    user_id: "u",
    goal_id: "goal-1",
    start_date: "2026-11-03T09:00:00Z",
    end_date: "2026-11-03T10:00:00Z",
    ...extra,
  }
}

beforeEach(() => {
  complete.mockReset()
  state = { loading: false, error: "", tasks: [], overdueIds: [], hiddenByFilterCount: 0 }
  goals = []
})

const goalWith = (id: string, title: string, tasks: Task[]): Goal =>
  ({
    id,
    title,
    status: "active",
    created_at: "2026-01-01T00:00:00Z",
    target_date: null,
    metadata: {},
    tasks,
    keyResults: [],
  }) as unknown as Goal
afterEach(cleanup)

describe("TodayTasksCard", () => {
  it("renders each task as a complete button beside a link — never nested", () => {
    state.tasks = [task("t1", "Draft the weekly plan")]
    render(<TodayTasksCard />)

    const link = screen.getByRole("link", { name: /Draft the weekly plan/ })
    expect(link.getAttribute("href")).toBe("/goals/goal-1/tasks?task=t1")
    expect(within(link).queryByRole("button")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: 'Mark "Draft the weekly plan" complete' }))
    // Not the plain toggle: the row leaves this list, so it needs an Undo.
    expect(complete).toHaveBeenCalledWith("t1")
  })

  it("links a standalone task to the calendar and flags overdue ones", () => {
    state.tasks = [task("t2", "Personal errand", { goal_id: null })]
    state.overdueIds = ["t2"]
    render(<TodayTasksCard />)
    expect(screen.getByRole("link", { name: /Personal errand/ }).getAttribute("href")).toBe(
      "/goals/calendar",
    )
    expect(screen.getByText("Overdue")).toBeTruthy()
  })

  it("caps the list at three and links to the rest", () => {
    state.tasks = ["a", "b", "c", "d", "e", "f", "g"].map((id) => task(id, `Task ${id}`))
    render(<TodayTasksCard />)
    expect(screen.getAllByRole("link", { name: /^Task / })).toHaveLength(3)
    const more = screen.getByRole("link", { name: "+4 more tasks today" })
    expect(more.getAttribute("href")).toBe("/goals/tasks")
  })

  it("leaves blocked tasks out — they can't be done now", () => {
    state.tasks = [
      task("ok", "Write the summary"),
      task("stuck", "Waiting on a reply", { status: "blocked" }),
    ]
    render(<TodayTasksCard />)
    expect(screen.getByRole("link", { name: /Write the summary/ })).toBeTruthy()
    expect(screen.queryByText("Waiting on a reply")).toBeNull()
  })

  it("does not call the day done when the only open task is blocked", () => {
    state.tasks = [task("stuck", "Waiting on a reply", { status: "blocked" })]
    render(<TodayTasksCard />)
    expect(screen.queryByText(/All tasks done/)).toBeNull()
    expect(screen.getByText(/1 task for today is\s+blocked/)).toBeTruthy()
    expect(screen.getByRole("link", { name: "Open Tasks" }).getAttribute("href")).toBe(
      "/goals/tasks",
    )
  })

  it("fills free rows with suggestions, shown apart and without a checkbox", () => {
    state.tasks = [task("t1", "Due today")]
    goals = [
      goalWith("goal-1", "Ship the side project", [
        task("t1", "Due today"),
        task("later", "Write the release notes", { end_date: "2027-03-01T10:00:00Z" }),
      ]),
      goalWith("goal-2", "Read more", [
        task("book", "Pick the next book", {
          goal_id: "goal-2",
          end_date: undefined,
          start_date: undefined,
        }),
      ]),
    ]
    render(<TodayTasksCard />)

    expect(screen.getByText(/Suggested next/)).toBeTruthy()
    const suggested = screen.getByRole("list", { name: "Suggested next tasks" })
    const links = within(suggested).getAllByRole("link")
    // One per goal, and never the task already listed as due today.
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/goals/goal-1/tasks?task=later",
      "/goals/goal-2/tasks?task=book",
    ])
    expect(within(suggested).getByText("Ship the side project")).toBeTruthy()
    // A suggestion is a link only: nothing is completed or created from it.
    expect(within(suggested).queryByRole("button")).toBeNull()
    expect(screen.getAllByRole("button")).toHaveLength(1)
  })

  it("offers no suggestions when three tasks are already due", () => {
    state.tasks = ["a", "b", "c"].map((id) => task(id, `Task ${id}`))
    goals = [goalWith("goal-1", "Goal", [task("later", "Later task")])]
    render(<TodayTasksCard />)
    expect(screen.queryByText(/Suggested next/)).toBeNull()
  })

  it("offers no suggestions while tasks are loading or failed", () => {
    goals = [goalWith("goal-1", "Goal", [task("later", "Later task")])]
    state.loading = true
    const { unmount } = render(<TodayTasksCard />)
    expect(screen.queryByText(/Suggested next/)).toBeNull()
    unmount()

    state.loading = false
    state.error = "Failed to load tasks."
    render(<TodayTasksCard />)
    expect(screen.queryByText(/Suggested next/)).toBeNull()
  })

  it("shows an alert on error and a next step when empty", () => {
    state.error = "Failed to load tasks."
    const { unmount } = render(<TodayTasksCard />)
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load today's tasks.")
    unmount()

    state.error = ""
    render(<TodayTasksCard />)
    expect(screen.getByText(/No tasks for today/)).toBeTruthy()
    expect(screen.getByRole("link", { name: "Add a task for today" }).getAttribute("href")).toBe(
      "/goals/tasks",
    )
  })

  it("says when the saved goal filter hides every task, instead of 'no tasks'", () => {
    state.hiddenByFilterCount = 2
    render(<TodayTasksCard />)
    expect(screen.getByText(/2 tasks are hidden by your goal filter/)).toBeTruthy()
    expect(screen.queryByText(/No tasks for today/)).toBeNull()
    expect(screen.getByRole("link", { name: "Change it in Tasks" }).getAttribute("href")).toBe(
      "/goals/tasks",
    )
  })
})
