/** @vitest-environment jsdom */

import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import type { TimelineEntry } from "@/lib/timeline"

const entries = vi.hoisted<TimelineEntry[]>(() => [
  {
    id: "task-1",
    kind: "task",
    occurredAt: new Date(2026, 11, 24, 20, 0).toISOString(),
    title: "Water the plants",
  },
])

// The same list every time, as the query cache returns unchanged data.
vi.mock("@/hooks/useTimeline", () => ({
  useTimeline: () => ({ entries, loading: false, error: "" }),
}))
vi.mock("@/hooks/useSessionTimer", () => ({ useSessionTimer: () => undefined }))
vi.mock("@/components/timeline/LogActivityDialog", () => ({ LogActivityDialog: () => null }))

import { TimelineView } from "./TimelineView"

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 24, 21, 0))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('stops calling yesterday "Today" when the app was left open overnight', () => {
  render(<TimelineView />)
  expect(screen.getByRole("heading", { name: "Today" })).toBeTruthy()

  act(() => {
    vi.advanceTimersByTime(11 * 60 * 60_000)
  })
  expect(screen.getByRole("heading", { name: "Yesterday" })).toBeTruthy()
  expect(screen.queryByRole("heading", { name: "Today" })).toBeNull()
})
