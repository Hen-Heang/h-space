/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { Habit } from "@/lib/types"

// Synthetic habit only.
const TODAY = "2026-11-09"
const state = vi.hoisted(() => ({ loadFailed: false }))
const toggleCheckin = vi.hoisted(() => vi.fn())
const refetch = vi.hoisted(() => vi.fn())

vi.mock("@/hooks/useHabits", () => ({
  toCheckinDate: () => TODAY,
  useHabitCheckins: () => ({
    checkins: [],
    currentStreak: 0,
    milestone: null,
    loading: false,
    loadFailed: state.loadFailed,
    pendingDates: new Set(),
    toggleCheckin,
    refetch,
  }),
}))
vi.mock("@/components/reminders/ReminderButton", () => ({ ReminderButton: () => null }))
vi.mock("./WeekStrip", () => ({ WeekStrip: () => <div data-testid="week" /> }))

import { HabitCard } from "./HabitCard"

const HABIT: Habit = {
  id: "h1",
  label: "Read",
  category: "reading",
  active: true,
  startedAt: "2026-01-01",
  createdAt: "2026-01-01T00:00:00Z",
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  state.loadFailed = false
})

describe("HabitCard", () => {
  it("checks in for today, and shows the week", () => {
    render(<HabitCard habit={HABIT} />)
    fireEvent.click(screen.getByRole("button", { name: "Check in Read for today" }))
    expect(toggleCheckin).toHaveBeenCalledWith(TODAY)
    expect(screen.getByTestId("week")).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("offers no check-in when the check-ins couldn't be loaded: today may be done already", () => {
    state.loadFailed = true
    render(<HabitCard habit={HABIT} />)
    expect(screen.queryByRole("button", { name: "Check in Read for today" })).toBeNull()
    expect(screen.queryByTestId("week")).toBeNull()
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load")
    fireEvent.click(screen.getByRole("button", { name: "Try again to load Read" }))
    expect(refetch).toHaveBeenCalledTimes(1)
    expect(toggleCheckin).not.toHaveBeenCalled()
  })
})
