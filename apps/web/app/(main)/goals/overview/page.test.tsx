/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const list = vi.hoisted(() => vi.fn<() => Promise<unknown[]>>())

vi.mock("@/lib/api", () => ({
  goalsApi: { list },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-a" }))
vi.mock("next/navigation", () => ({
  usePathname: () => "/goals/overview",
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock("@/components/goals/GoalTasksSnapshot", () => ({ GoalTasksSnapshot: () => null }))

import GoalsOverviewPage from "./page"

const open = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <GoalsOverviewPage />
    </QueryClientProvider>,
  )

beforeEach(() => {
  list.mockReset()
})
afterEach(cleanup)

describe("Goals overview counts", () => {
  it("leaves them out after a failed load, instead of showing 0", async () => {
    list.mockRejectedValue(new TypeError("Failed to fetch"))
    open()
    expect(await screen.findByText("Couldn't load your goals.")).toBeTruthy()
    expect(screen.queryByText("Completed")).toBeNull()
  })

  it("shows them once the goals are known, also when they are 0", async () => {
    list.mockResolvedValue([])
    open()
    await waitFor(() => expect(list).toHaveBeenCalled())
    expect((await screen.findByText("Completed")).nextSibling?.textContent).toBe("0")
  })
})
