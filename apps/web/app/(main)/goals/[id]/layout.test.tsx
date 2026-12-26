/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Synthetic goal only.
const get = vi.hoisted(() => vi.fn<() => Promise<unknown>>())

vi.mock("@/lib/api", async () => ({
  goalsApi: { get, getTasks: async () => [], getMembers: async () => [] },
  tasksApi: {},
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
  isNotFoundError: (await import("@/lib/api/errors")).isNotFoundError,
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-a" }))
vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "g1" }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock("@/hooks/useGoalPlan", () => ({
  useGoalPlan: () => ({
    phases: [],
    phasesLoading: false,
    rules: [],
    rulesLoading: false,
    refetchPhases: vi.fn(),
    refetchRules: vi.fn(),
  }),
}))
vi.mock("@/components/layout/mobile-header-title", () => ({ useMobileHeaderTitle: vi.fn() }))
vi.mock("@/components/goals/detail/GoalDetailHeader", () => ({
  GoalDetailHeader: ({ goal }: { goal: { title: string } }) => <h2>{goal.title}</h2>,
}))
vi.mock("@/components/goals/detail/GoalDetailNav", () => ({ GoalDetailNav: () => null }))
vi.mock("@/components/goals/detail/CoachPanel", () => ({ CoachPanel: () => null }))
vi.mock("@/components/goals/detail/ManagementPanel", () => ({ ManagementPanel: () => null }))
vi.mock("@/components/goals/detail/AiTaskPlanDialog", () => ({ AiTaskPlanDialog: () => null }))
vi.mock("@/components/calendar/AddTaskDialog", () => ({ AddTaskDialog: () => null }))
vi.mock("@/components/goals/EditGoalSlidePanel", () => ({ EditGoalSlidePanel: () => null }))
vi.mock("@/components/goals/DeleteConfirmDialog", () => ({ DeleteConfirmDialog: () => null }))

import GoalDetailLayout from "./layout"

const goal = {
  id: "g1",
  title: "Synthetic goal",
  status: "active",
  target_date: null,
  no_duration: true,
  metadata: {},
  user_id: "user-a",
}

function open() {
  // The real number of retries, without the seconds between them.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
  render(
    <QueryClientProvider client={queryClient}>
      <GoalDetailLayout>goal content</GoalDetailLayout>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  get.mockReset()
  vi.mocked(toast.error).mockClear()
})
afterEach(cleanup)

describe("Goal page that can't show its goal", () => {
  it("doesn't tell people that their goal is deleted when the load failed", async () => {
    get.mockRejectedValue(new TypeError("Failed to fetch"))
    open()

    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load this goal")
    expect(screen.queryByText("Goal not found")).toBeNull()
    expect(screen.queryByText(/may have been deleted/)).toBeNull()
  })

  it("shows the goal after Try again", async () => {
    get.mockRejectedValue(new TypeError("Failed to fetch"))
    open()
    const button = await screen.findByRole("button", { name: "Try again" })

    get.mockResolvedValue(goal)
    fireEvent.click(button)
    expect(await screen.findByRole("heading", { name: "Synthetic goal" })).toBeTruthy()
    expect(screen.getByText("goal content")).toBeTruthy()
  })

  it("says 'Goal not found' at once when the server has no such goal", async () => {
    get.mockRejectedValue({ code: "PGRST116", message: "0 rows" })
    open()

    expect(await screen.findByRole("heading", { name: "Goal not found" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull()
    // One request, and no "please try again" message for something that isn't there.
    expect(get).toHaveBeenCalledTimes(1)
    expect(toast.error).not.toHaveBeenCalled()
  })
})
