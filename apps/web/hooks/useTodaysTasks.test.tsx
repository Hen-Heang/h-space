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

const { toast } = await import("sonner")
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
  return { ...renderHook(() => useTodaysTasks(), { wrapper }), queryClient }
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

describe("useTodaysTasks completion with Undo (for lists of open tasks, such as Home)", () => {
  type Options = { description?: string; action: { label: string; onClick: () => void } }

  /** The newest message of a kind, with its button. */
  function lastMessage(kind: "success" | "error") {
    const [title, options] = vi.mocked(toast[kind]).mock.lastCall as unknown as [string, Options]
    return { title, ...options }
  }

  async function complete(extra: Partial<Task> = {}) {
    api.tasksRange.mockResolvedValueOnce([task("t1", extra)])
    const hook = setup()
    await waitFor(() => expect(hook.result.current.totalCount).toBe(1))
    await act(() => hook.result.current.completeWithUndo("t1"))
    return hook
  }

  it("offers Undo once the task is saved, not before", async () => {
    let finishSave = () => {}
    api.tasksUpdate.mockImplementationOnce(
      (id, patch) =>
        new Promise((resolve) => {
          finishSave = () => resolve({ id, ...patch })
        }),
    )
    api.tasksRange.mockResolvedValueOnce([task("t1")])
    const { result } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(1))

    act(() => void result.current.completeWithUndo("t1"))
    await waitFor(() => expect(result.current.tasks[0].completed).toBe(true))
    expect(toast.success).not.toHaveBeenCalled()

    await act(async () => finishSave())
    expect(lastMessage("success")).toMatchObject({
      title: "Task completed",
      description: "Task t1",
      action: { label: "Undo" },
    })
  })

  it.each<[string, Partial<Task>]>([
    ["in progress", { status: "in_progress", blocked_reason: null }],
    ["blocked, with its reason", { status: "blocked", blocked_reason: "Waiting for a reply" }],
  ])("Undo brings back a task that was %s", async (_name, earlier) => {
    const { result } = await complete(earlier)
    await waitFor(() => expect(result.current.tasks[0].completed).toBe(true))
    const goalFetches = api.goalsList.mock.calls.length

    await act(async () => lastMessage("success").action.onClick())

    expect(api.tasksUpdate).toHaveBeenLastCalledWith("t1", { ...earlier, completed: false })
    await waitFor(() =>
      expect(result.current.tasks[0]).toMatchObject({ ...earlier, completed: false }),
    )
    // Goal cards count open tasks, so they load again too.
    await waitFor(() => expect(api.goalsList.mock.calls.length).toBeGreaterThan(goalFetches))
  })

  // Each of these screens keeps its own copy of the task, and Undo can be
  // pressed while it is open.
  it.each([
    ["the goal's page", ["goal", "g1", "tasks"]],
    ["the calendar", ["calendar-tasks", "personal"]],
    ["the timeline", ["timeline", "tasks", "user-a", { from: "a", to: "b" }]],
  ])("completing and Undo both refresh %s", async (_screen, queryKey) => {
    api.tasksRange.mockResolvedValueOnce([task("t1", { goal_id: "g1" })])
    const { result, queryClient } = setup()
    await waitFor(() => expect(result.current.totalCount).toBe(1))
    const outdated = () => queryClient.getQueryState(queryKey)?.isInvalidated

    queryClient.setQueryData(queryKey, [])
    await act(() => result.current.completeWithUndo("t1"))
    expect(outdated()).toBe(true)

    // The screen has loaded the completed task in the meantime.
    queryClient.setQueryData(queryKey, [])
    expect(outdated()).toBe(false)
    await act(async () => lastMessage("success").action.onClick())
    expect(outdated()).toBe(true)
  })

  it("Undo re-opens an older task that never had a status", async () => {
    const { result } = await complete()
    await waitFor(() => expect(result.current.tasks[0].completed).toBe(true))
    await act(async () => lastMessage("success").action.onClick())
    await waitFor(() => expect(result.current.tasks[0].completed).toBe(false))
    expect(["scheduled", "backlog"]).toContain(result.current.tasks[0].status)
  })

  it("Undo still works after leaving the page", async () => {
    const { unmount } = await complete({ status: "in_progress" })
    unmount()
    await act(async () => lastMessage("success").action.onClick())
    expect(api.tasksUpdate).toHaveBeenLastCalledWith(
      "t1",
      expect.objectContaining({ status: "in_progress", completed: false }),
    )
  })

  it("keeps the task completed when Undo can't be saved, and offers another try", async () => {
    const { result } = await complete({ status: "in_progress" })
    api.tasksUpdate.mockRejectedValueOnce(new Error("offline"))
    await act(async () => lastMessage("success").action.onClick())

    expect(lastMessage("error")).toMatchObject({
      title: "Could not undo",
      action: { label: "Try again" },
    })
    await waitFor(() =>
      expect(result.current.tasks[0]).toMatchObject({ completed: true, status: "completed" }),
    )

    await act(async () => lastMessage("error").action.onClick())
    await waitFor(() =>
      expect(result.current.tasks[0]).toMatchObject({ completed: false, status: "in_progress" }),
    )
  })

  it("offers no Undo when completing fails: the task comes back as it was", async () => {
    api.tasksUpdate.mockRejectedValueOnce(new Error("offline"))
    const earlier = { status: "blocked", blocked_reason: "Waiting for a reply" } as const
    const { result } = await complete(earlier)

    expect(toast.success).not.toHaveBeenCalled()
    expect(lastMessage("error").title).toBe("Could not update task")
    await waitFor(() =>
      expect(result.current.tasks[0]).toMatchObject({ ...earlier, completed: false }),
    )
  })

  it("does nothing for a task that is already completed", async () => {
    await complete({ completed: true, status: "completed" })
    expect(api.tasksUpdate).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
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
