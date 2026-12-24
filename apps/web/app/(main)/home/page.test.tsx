/** @vitest-environment jsdom */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/home/ActiveGoalsCard", () => ({ ActiveGoalsCard: () => <p>[goals]</p> }))
vi.mock("@/components/home/TodayTasksCard", () => ({ TodayTasksCard: () => <p>[tasks]</p> }))
vi.mock("@/components/home/TodayHabitCheckins", () => ({
  TodayHabitCheckins: () => <p>[habits]</p>,
}))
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

describe("Home", () => {
  it("shows habit check-ins after today's tasks and before goals", () => {
    const { container } = render(<HomePage />)
    expect(container.textContent?.match(/\[\w+\]/g)).toEqual(["[tasks]", "[habits]", "[goals]"])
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
