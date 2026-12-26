/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

// An account that hasn't created a recovery plan yet. The habit-scoped
// queries are disabled for it, which used to count as "loading": Plan showed
// its skeleton for good, and Urge a dark full screen with no way out.

vi.mock("@/lib/api", () => ({
  recoveryApi: { getHabits: async () => [], getTriggers: async () => [] },
  progressApi: {},
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-1" }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@/hooks/useGoals", () => ({ useGoals: () => ({ sortedGoals: [] }) }))
vi.mock("@/components/recovery/RecoveryShell", () => ({
  RecoveryShell: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

import RecoveryPlanPage from "./plan/page"
import RecoveryUrgePage from "./urge/page"

afterEach(cleanup)

const show = (page: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {page}
    </QueryClientProvider>,
  )

describe("Recovery with no plan yet", () => {
  it("Plan says to create one instead of loading forever", async () => {
    show(<RecoveryPlanPage />)
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Create a private recovery plan first.",
    )
    expect(screen.queryByRole("status", { name: "Loading" })).toBeNull()
  })

  it("Urge says the same and links back to Recovery", async () => {
    show(<RecoveryUrgePage />)
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Create a private recovery plan first.",
    )
    expect(screen.getByRole("link", { name: "Recovery" }).getAttribute("href")).toBe(
      "/growth/recovery",
    )
  })
})
