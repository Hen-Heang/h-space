/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { ReactElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Every request that the Morning and Weekly reviews count from. Synthetic: an
// account with nothing in it.
const api = vi.hoisted(() => {
  const empty = () => vi.fn<() => Promise<unknown>>()
  return {
    dashboard: empty(),
    goals: empty(),
    habits: empty(),
    checkins: empty(),
    reminders: empty(),
    tasks: empty(),
  }
})

vi.mock("@/lib/api", () => ({
  progressApi: {
    getDashboard: api.dashboard,
    getActivityLog: async () => [],
    logDuration: async () => undefined,
  },
  goalsApi: { list: api.goals },
  habitsApi: { getHabits: api.habits, getCheckinsInRange: api.checkins },
  remindersApi: { list: api.reminders },
  tasksApi: { range: api.tasks },
  manualActivitiesApi: { list: async () => [] },
  journalApi: { list: async () => [] },
  recoveryApi: { getDailyCheckInsInRange: async () => [] },
  reviewApi: { summarize: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-a" }))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import { MorningReview } from "./MorningReview"
import { WeeklyReview } from "./WeeklyReview"

const failed = () => Promise.reject(new TypeError("Failed to fetch"))

function open(review: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={queryClient}>{review}</QueryClientProvider>)
  return queryClient
}

beforeEach(() => {
  for (const request of Object.values(api)) request.mockReset().mockResolvedValue([])
  api.dashboard.mockResolvedValue({ stats: { streakDays: 4 }, chartData: [] })
})
afterEach(cleanup)

describe("Morning review", () => {
  it.each(["dashboard", "goals", "habits", "checkins", "reminders", "tasks"] as const)(
    "shows an error, not zeros, when %s can't be loaded",
    async (name) => {
      api[name].mockImplementation(failed)
      open(<MorningReview />)

      expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load this review")
      expect(screen.queryByText(/day streak/)).toBeNull()
      expect(screen.queryByText("0 scheduled")).toBeNull()
    },
  )

  it("asks again only for what failed, then shows the review", async () => {
    api.reminders.mockImplementationOnce(failed)
    open(<MorningReview />)

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }))
    expect(await screen.findByText("4 day streak")).toBeTruthy()
    expect(api.reminders).toHaveBeenCalledTimes(2)
    expect(api.dashboard).toHaveBeenCalledTimes(1)
  })

  it("keeps the review on screen when only a later refresh fails", async () => {
    const queryClient = open(<MorningReview />)
    await screen.findByText("4 day streak")

    api.dashboard.mockImplementation(failed)
    await act(() => queryClient.invalidateQueries())
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(2))
    expect(screen.getByText("4 day streak")).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
  })
})

describe("Weekly review", () => {
  it.each(["goals", "habits", "checkins", "tasks"] as const)(
    "shows an error, not zeros, when %s can't be loaded",
    async (name) => {
      api[name].mockImplementation(failed)
      open(<WeeklyReview />)

      expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load this review")
      expect(screen.queryByText("This week, at a glance.")).toBeNull()
    },
  )

  it("shows the week when everything loads", async () => {
    open(<WeeklyReview />)
    expect(await screen.findByText("This week, at a glance.")).toBeTruthy()
  })
})
