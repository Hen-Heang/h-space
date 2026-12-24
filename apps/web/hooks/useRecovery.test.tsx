/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({
  getEvents: vi.fn(async () => []),
  getPlans: vi.fn(async () => []),
  getDailyCheckIns: vi.fn(async () => []),
  getProtectionItems: vi.fn(async () => []),
  getWeeklyReviews: vi.fn(async () => []),
}))

vi.mock("@/lib/api", () => ({ recoveryApi: api, progressApi: {} }))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-1" }))
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }))

const {
  useRecoveryDailyCheckIns,
  useRecoveryEvents,
  useRecoveryPlans,
  useRecoveryProtection,
  useRecoveryWeeklyReviews,
} = await import("./useRecovery")

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const hooks = [
  ["useRecoveryEvents", useRecoveryEvents, api.getEvents],
  ["useRecoveryPlans", useRecoveryPlans, api.getPlans],
  ["useRecoveryDailyCheckIns", useRecoveryDailyCheckIns, api.getDailyCheckIns],
  ["useRecoveryProtection", useRecoveryProtection, api.getProtectionItems],
  ["useRecoveryWeeklyReviews", useRecoveryWeeklyReviews, api.getWeeklyReviews],
] as const

describe.each(hooks)("%s", (_name, useHook, request) => {
  it("isn't loading when there is no habit to load for", () => {
    const { result } = renderHook(() => useHook(null), { wrapper })
    expect(result.current.loading).toBe(false)
    expect(request).not.toHaveBeenCalled()
  })

  it("is loading until a habit's records arrive", async () => {
    const { result } = renderHook(() => useHook("habit-1"), { wrapper })
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(request).toHaveBeenCalledWith("habit-1")
  })
})
