/** @vitest-environment jsdom */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/home/ActiveGoalsCard", () => ({ ActiveGoalsCard: () => null }))
vi.mock("@/components/home/TodayTasksCard", () => ({ TodayTasksCard: () => null }))
vi.mock("@/hooks/useProfileImage", () => ({ useProfileImage: () => ({ firstName: "" }) }))
vi.mock("@/hooks/useVocab", () => ({ useVocabDueCount: () => ({ dueCount: 0, known: false }) }))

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
