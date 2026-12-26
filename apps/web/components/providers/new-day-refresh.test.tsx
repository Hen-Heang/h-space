/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query"
import { act, cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { NewDayRefresh } from "./new-day-refresh"

const HOUR = 60 * 60_000
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

function Screen({ queryKey, load }: { queryKey: string[]; load: () => Promise<unknown> }) {
  useQuery({ queryKey, queryFn: load })
  return null
}

function open(queryKey: string[], load: () => Promise<unknown>) {
  // The app's own defaults (app-providers.tsx).
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NewDayRefresh />
      <Screen queryKey={queryKey} load={load} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 24, 21, 0))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe("NewDayRefresh", () => {
  it("loads the open screen again on a new day, once, and not before", async () => {
    const load = vi.fn(async () => [])
    open(["tasks", "today"], load)
    await pass(HOUR)
    expect(load).toHaveBeenCalledTimes(1)

    await pass(10 * HOUR)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("leaves a study plan alone while its timer runs", async () => {
    const load = vi.fn(async () => ({
      activities: [{ status: "completed" }, { status: "active" }],
    }))
    open(["daily-study-plan", "today"], load)
    await pass(12 * HOUR)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("loads the new day's study plan when no timer runs", async () => {
    const load = vi.fn(async () => ({
      activities: [{ status: "completed" }, { status: "pending" }],
    }))
    open(["daily-study-plan", "today"], load)
    await pass(12 * HOUR)
    expect(load).toHaveBeenCalledTimes(2)
  })
})
