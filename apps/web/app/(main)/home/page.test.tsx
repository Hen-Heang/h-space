/** @vitest-environment jsdom */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Home's four sections (Hengo V2) load their own data; this test is about the
// header only.
vi.mock("@/components/home/FocusGoalCard", () => ({ FocusGoalCard: () => null }))
vi.mock("@/components/home/TodayTasksCard", () => ({ TodayTasksCard: () => null }))
vi.mock("@/components/home/LearningCard", () => ({ LearningCard: () => null }))
vi.mock("@/components/home/WeekSummary", () => ({ WeekSummary: () => null }))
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
