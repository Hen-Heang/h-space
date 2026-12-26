/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Never answers: only the month that is asked for matters here.
const load = vi.hoisted(() => vi.fn<(month: string) => Promise<never>>(() => new Promise(() => {})))

vi.mock("@/lib/query/finance-queries", () => {
  const monthQuery = (name: string) => (month: string) => ({
    queryKey: ["finance", name, month],
    queryFn: () => load(month),
  })
  return { overviewQuery: monthQuery("overview"), analyticsQuery: monthQuery("analytics") }
})

import { AnalyticsView } from "./analytics/analytics-view"
import { FinanceOverview } from "./finance-overview"

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 31, 21, 0))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe("Finance left open on the last evening of a month", () => {
  it.each([
    ["the overview", FinanceOverview],
    ["analytics", AnalyticsView],
  ])("%s shows and loads the new month in the morning", (_, Screen) => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Screen />
      </QueryClientProvider>,
    )
    expect(screen.getByText("December 2026")).toBeTruthy()
    expect(load).toHaveBeenLastCalledWith("2026-12")

    act(() => {
      vi.advanceTimersByTime(11 * 60 * 60_000)
    })
    expect(screen.getByText("January 2027")).toBeTruthy()
    expect(load).toHaveBeenLastCalledWith("2027-01")
  })
})
