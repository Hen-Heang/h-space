/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { Habit } from "@/lib/types"

// Synthetic habits only. `streaks` maps habit id → current streak; `done`,
// `saving` and `unknown` list the habits checked in today, those still being
// saved, and those whose check-ins couldn't be loaded.
const TODAY = "2026-11-09"
const NO_HABITS = {
  habits: [] as Habit[],
  streaks: {} as Record<string, number>,
  done: [] as string[],
  saving: [] as string[],
  unknown: [] as string[],
  loading: false,
  error: "",
  loadFailed: false,
}
const habitState = vi.hoisted(() => ({}) as typeof NO_HABITS)
const toggleCheckin = vi.hoisted(() => vi.fn())
const refetchCheckins = vi.hoisted(() => vi.fn())
Object.assign(habitState, NO_HABITS)

vi.mock("@/hooks/useHabits", () => ({
  toCheckinDate: () => TODAY,
  useHabits: () => ({
    activeHabits: habitState.habits,
    loading: habitState.loading,
    error: habitState.error,
    loadFailed: habitState.loadFailed,
  }),
  useHabitCheckins: (habitId: string) => ({
    checkins: habitState.done.includes(habitId)
      ? [{ id: "c1", habitId, date: TODAY, completed: true }]
      : [],
    currentStreak: habitState.streaks[habitId] ?? 0,
    loading: false,
    loadFailed: habitState.unknown.includes(habitId),
    refetch: () => refetchCheckins(habitId),
    pendingDates: new Set(habitState.saving.includes(habitId) ? [TODAY] : []),
    toggleCheckin: (date: string) => toggleCheckin(habitId, date),
  }),
}))

import { CompactSummary } from "./home-primitives"
import { TodayHabitCheckins } from "./TodayHabitCheckins"

afterEach(() => {
  cleanup()
  toggleCheckin.mockReset()
  refetchCheckins.mockReset()
  Object.assign(habitState, NO_HABITS)
})

const habit = (id: string, label: string): Habit => ({
  id,
  label,
  category: "reading",
  active: true,
  startedAt: "2026-01-01",
  createdAt: "2026-01-01T00:00:00Z",
})

describe("CompactSummary", () => {
  it("uses a muted navigation link by default", () => {
    render(
      <CompactSummary title="Active goals" action={{ href: "/goals", label: "All goals" }}>
        <p>rows</p>
      </CompactSummary>,
    )
    const link = screen.getByRole("link", { name: "All goals" })
    expect(link.className).toContain("text-muted-foreground")
    expect(link.className).not.toContain("text-primary")
  })

  it("uses the accent only for an emphasised next step", () => {
    render(
      <CompactSummary
        title="Korean practice"
        action={{ href: "/practice", label: "Start practice", emphasis: true }}
      >
        <p>rows</p>
      </CompactSummary>,
    )
    expect(screen.getByRole("link", { name: "Start practice" }).className).toContain("text-primary")
  })

  it("is a peer section with a real h2, not a heading nested under another", () => {
    render(
      <CompactSummary title="Goals">
        <p>rows</p>
      </CompactSummary>,
    )
    const heading = screen.getByRole("heading", { level: 2, name: "Goals" })
    expect(heading.className).not.toContain("text-muted-foreground")
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull()
  })
})

describe("TodayHabitCheckins", () => {
  it("names its link 'All habits'", () => {
    habitState.habits = [habit("h1", "Read")]
    render(<TodayHabitCheckins />)
    expect(screen.getByRole("link", { name: "All habits" }).getAttribute("href")).toBe(
      "/growth/habits",
    )
  })

  it("shows habit streaks as plain text, not a flame", () => {
    habitState.habits = [habit("h1", "Read"), habit("h2", "Walk")]
    habitState.streaks = { h1: 12, h2: 1 }
    const { container } = render(<TodayHabitCheckins />)
    expect(screen.getByLabelText("12-day streak").textContent).toBe("12 days")
    expect(screen.getByLabelText("1-day streak").textContent).toBe("1 day")
    expect(container.querySelector(".lucide-flame")).toBeNull()
  })

  it("checks a habit in for today with one tap, and undoes it with the next", () => {
    habitState.habits = [habit("h1", "Read"), habit("h2", "Walk")]
    habitState.done = ["h2"]
    render(<TodayHabitCheckins />)

    fireEvent.click(screen.getByRole("button", { name: "Check in Read for today" }))
    fireEvent.click(screen.getByRole("button", { name: "Undo today's check-in for Walk" }))
    expect(toggleCheckin.mock.calls).toEqual([
      ["h1", TODAY],
      ["h2", TODAY],
    ])
  })

  it("tells screen readers while a check-in is being saved", () => {
    habitState.habits = [habit("h1", "Read"), habit("h2", "Walk")]
    habitState.saving = ["h1"]
    render(<TodayHabitCheckins />)
    const busy = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-busy")
    expect(busy("Check in Read for today")).toBe("true")
    expect(busy("Check in Walk for today")).toBeNull()
  })

  it("shows five habits and links to the rest", () => {
    habitState.habits = ["1", "2", "3", "4", "5", "6"].map((n) => habit(n, `Habit ${n}`))
    const { unmount } = render(<TodayHabitCheckins />)
    expect(screen.getAllByRole("listitem")).toHaveLength(5)
    expect(screen.getByRole("link", { name: "+1 more habit" }).getAttribute("href")).toBe(
      "/growth/habits",
    )
    unmount()

    habitState.habits = habitState.habits.slice(0, 5)
    render(<TodayHabitCheckins />)
    expect(screen.queryByRole("link", { name: /more habit/ })).toBeNull()
  })

  it("doesn't show a habit as not done when its check-ins couldn't be loaded", () => {
    habitState.habits = [habit("h1", "Read"), habit("h2", "Walk")]
    habitState.unknown = ["h1"]
    render(<TodayHabitCheckins />)

    expect(screen.queryByRole("button", { name: "Check in Read for today" })).toBeNull()
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load")
    fireEvent.click(screen.getByRole("button", { name: "Try again to load Read" }))
    expect(refetchCheckins.mock.calls).toEqual([["h1"]])
    expect(toggleCheckin).not.toHaveBeenCalled()
    // The other habit still works.
    expect(screen.getByRole("button", { name: "Check in Walk for today" })).toBeTruthy()
  })

  it("says when habits couldn't be loaded, instead of 'no habits'", () => {
    habitState.error = "Failed to load habits."
    habitState.loadFailed = true
    render(<TodayHabitCheckins />)
    expect(screen.getByRole("alert").textContent).toContain("Couldn't load your habits.")
    expect(screen.queryByText(/No active habits/)).toBeNull()
  })

  it("keeps the habits when only a refresh failed", () => {
    habitState.habits = [habit("h1", "Read")]
    habitState.error = "Failed to load habits."
    render(<TodayHabitCheckins />)
    expect(screen.getByRole("button", { name: "Check in Read for today" })).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("offers a way to add the first habit", () => {
    render(<TodayHabitCheckins />)
    expect(screen.getByText(/No active habits yet/)).toBeTruthy()
    expect(screen.getByRole("link", { name: "Add one" }).getAttribute("href")).toBe(
      "/growth/habits",
    )
  })
})
