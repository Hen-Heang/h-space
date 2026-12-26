/** @vitest-environment jsdom */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Home's sections load their own data; these tests are about the page itself.
vi.mock("@/components/home/FocusGoalCard", () => ({ FocusGoalCard: () => <p>[focus]</p> }))
vi.mock("@/components/home/TodayTasksCard", () => ({ TodayTasksCard: () => <p>[tasks]</p> }))
vi.mock("@/components/home/TodayHabitCheckins", () => ({
  TodayHabitCheckins: () => <p>[habits]</p>,
}))
vi.mock("@/components/home/LearningCard", () => ({ LearningCard: () => <p>[learning]</p> }))
vi.mock("@/components/home/WeekSummary", () => ({ WeekSummary: () => <p>[week]</p> }))
vi.mock("@/hooks/useProfileImage", () => ({ useProfileImage: () => ({ firstName: "" }) }))

import HomePage from "./page"

const label = (date: Date) =>
  date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 24, 21, 0))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe("Home", () => {
  it("shows habit check-ins in Today, right after today's tasks", () => {
    const { container } = render(<HomePage />)
    expect(container.textContent?.match(/\[\w+\]/g)).toEqual([
      "[focus]",
      "[tasks]",
      "[habits]",
      "[learning]",
      "[week]",
    ])
    // Inside the Today section, not a section of its own.
    const today = screen.getByRole("heading", { name: "Today" }).closest("section")
    expect(today?.textContent).toContain("[tasks]")
    expect(today?.textContent).toContain("[habits]")
  })
})

describe("Home left open overnight", () => {
  it("shows the new date and greeting in the morning", () => {
    render(<HomePage />)
    expect(screen.getByText(label(new Date(2026, 11, 24)))).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Good evening" })).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(11 * 60 * 60_000)
    })
    expect(screen.getByText(label(new Date(2026, 11, 25)))).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Good morning" })).toBeTruthy()
  })
})
