/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { Task } from "@/lib/tasks"

// Synthetic goals and tasks only.
const api = vi.hoisted(() => ({
  goalsList: vi.fn(async () => [{ id: "g1", title: "Synthetic goal" }]),
  tasksRange: vi.fn(async (): Promise<Task[]> => []),
  tasksUpdate: vi.fn(async (id: string, patch: Partial<Task>) => ({ id, ...patch })),
}))

vi.mock("@/lib/api", () => ({
  goalsApi: { list: api.goalsList },
  tasksApi: { range: api.tasksRange, update: api.tasksUpdate, create: vi.fn(), remove: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-a" }))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const { useTodaysTasks } = await import("./useTodaysTasks")

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function task(id: string, extra: Partial<Task> = {}): Task {
  const start = startOfToday()
  return {
    id,
    title: `Task ${id}`,
    description: "",
    completed: false,
    user_id: "user-a",
    goal_id: null,
    start_date: start.toISOString(),
    end_date: new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1).toISOString(),
    is_anytime: true,
    ...extra,
  } as Task
}

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(() => useTodaysTasks(), { wrapper })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe("useTodaysTasks completion (B1: status and completed stay in step)", () => {
  it("completes a task with taskCompletionPatch — status 'completed', not just the boolean", async () => {
    api.tasksRange.mockResolvedValueOnce([task("t1")])
    const { result } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(1))

    await act(() => result.current.handleToggleTaskCompletion("t1", false))

    expect(api.tasksUpdate).toHaveBeenCalledWith("t1", { status: "completed", completed: true })
    // The optimistic cache entry carries both fields too (Home and Tasks share it).
    await waitFor(() =>
      expect(result.current.tasks[0]).toMatchObject({ completed: true, status: "completed" }),
    )
  })

  it("re-opens a task with a status derived from its schedule, never 'completed'", async () => {
    api.tasksRange.mockResolvedValueOnce([task("t1", { completed: true, status: "completed" })])
    const { result } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(1))

    await act(() => result.current.handleToggleTaskCompletion("t1", true))

    const [, patch] = api.tasksUpdate.mock.calls[0]
    expect(patch.completed).toBe(false)
    expect(patch.status).toBeDefined()
    expect(patch.status).not.toBe("completed")
  })

  it("refreshes the goals query so goal task counts agree after a completion", async () => {
    api.tasksRange.mockResolvedValueOnce([task("t1", { goal_id: "g1" })])
    const { result } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(1))
    const goalFetches = api.goalsList.mock.calls.length

    await act(() => result.current.handleToggleTaskCompletion("t1", false))

    await waitFor(() => expect(api.goalsList.mock.calls.length).toBeGreaterThan(goalFetches))
  })

  it("marks all complete with the same status patch", async () => {
    api.tasksRange.mockResolvedValueOnce([task("t1"), task("t2")])
    const { result } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(2))

    await act(() => result.current.handleMarkAllCompleted())

    expect(api.tasksUpdate).toHaveBeenCalledTimes(2)
    for (const [, patch] of api.tasksUpdate.mock.calls) {
      expect(patch).toEqual({ status: "completed", completed: true })
    }
  })
})

describe("useTodaysTasks goal filter", () => {
  it("reports tasks hidden by a saved filter and can show every goal again", async () => {
    // A saved selection with no goals: the goal's task is filtered out.
    localStorage.setItem("dg_todays_tasks_selected_goals_v1:user-a", "[]")
    api.tasksRange.mockResolvedValueOnce([task("t1", { goal_id: "g1" })])
    const { result } = setup()

    await waitFor(() => expect(result.current.isFiltered).toBe(true))
    expect(result.current.totalCount).toBe(0)
    expect(result.current.hiddenByFilterCount).toBe(1)

    act(() => result.current.showAllGoals())

    expect(result.current.isFiltered).toBe(false)
    expect(result.current.hiddenByFilterCount).toBe(0)
    expect(result.current.totalCount).toBe(1)
    expect(localStorage.getItem("dg_todays_tasks_selected_goals_v1:user-a")).toBe('["g1"]')
  })

  it("reports no filter and nothing hidden by default", async () => {
    api.tasksRange.mockResolvedValueOnce([task("t1", { goal_id: "g1" })])
    const { result } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(1))
    expect(result.current.isFiltered).toBe(false)
    expect(result.current.hiddenByFilterCount).toBe(0)
  })
})

describe("useTodaysTasks in an app left open overnight", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 24, 21, 0))
  })
  afterEach(() => vi.useRealTimers())

  it("moves yesterday's unfinished task to Overdue", async () => {
    api.tasksRange.mockResolvedValueOnce([task("t1")])
    const { result } = setup()
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result.current.groups.anytime.map((t) => t.id)).toEqual(["t1"])

    await act(() => vi.advanceTimersByTimeAsync(11 * 60 * 60_000))
    expect(result.current.groups.anytime).toEqual([])
    expect(result.current.groups.overdue.map((t) => t.id)).toEqual(["t1"])
  })
})
