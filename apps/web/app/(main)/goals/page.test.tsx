/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { Goal } from "@/lib/goals"

// Synthetic goals only.
const list = vi.hoisted(() => vi.fn<() => Promise<Goal[]>>())

vi.mock("@/lib/api", () => ({
  goalsApi: { list },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-a" }))
vi.mock("next/navigation", () => ({
  usePathname: () => "/goals",
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock("@/components/goals/EditGoalSlidePanel", () => ({ EditGoalSlidePanel: () => null }))

import GoalsPage from "./page"

const goal = {
  id: "g1",
  title: "Synthetic goal",
  description: "",
  target_date: null,
  no_duration: true,
  status: "active",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  metadata: {},
  user_id: "user-a",
  outcome_progress: 0,
  health_status: "on_track",
} as Goal

function open() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <GoalsPage />
    </QueryClientProvider>,
  )
  return queryClient
}

beforeEach(() => {
  list.mockReset()
})
afterEach(cleanup)

describe("Goals page when the goals can't be loaded", () => {
  it("says so, instead of 'No goals yet' and zero counts", async () => {
    list.mockRejectedValue(new TypeError("Failed to fetch"))
    open()

    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load your goals")
    expect(screen.queryByText("No goals yet")).toBeNull()
    expect(screen.queryByRole("group", { name: "Filter goals" })).toBeNull()
  })

  it("shows the goals after Try again", async () => {
    list.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue([goal])
    open()

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }))
    expect(await screen.findByText("Synthetic goal")).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("keeps the goals on screen when only a later refresh fails", async () => {
    list.mockResolvedValueOnce([goal]).mockRejectedValue(new TypeError("Failed to fetch"))
    const queryClient = open()
    await screen.findByText("Synthetic goal")

    await act(() => queryClient.invalidateQueries())
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2))
    expect(screen.getByText("Synthetic goal")).toBeTruthy()
    expect(screen.queryByText("Couldn't load your goals")).toBeNull()
  })

  it("still says 'No goals yet' to someone who has none", async () => {
    list.mockResolvedValue([])
    open()
    expect(await screen.findByText("No goals yet")).toBeTruthy()
  })
})
