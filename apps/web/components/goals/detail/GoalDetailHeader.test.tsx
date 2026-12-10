/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { Goal } from "@/lib/goals"

import { getHealthAction, GoalDetailHeader } from "./GoalDetailHeader"

afterEach(cleanup)

const goal = {
  id: "g1",
  title: "Ship it",
  status: "active",
  target_date: "2020-01-01",
  metadata: {},
} as unknown as Goal

function renderHeader(props: Partial<React.ComponentProps<typeof GoalDetailHeader>> = {}) {
  const handlers = { onToggleComplete: vi.fn(), onUpdateKeyResult: vi.fn() }
  render(
    <GoalDetailHeader
      goal={goal}
      deadlineInfo={null}
      health={{ status: "attention", reason: "All tasks are done and the deadline has passed." }}
      taskProgress={{ completed: 3, total: 3 }}
      outcomeProgress={40}
      isMutatingStatus={false}
      isOwner
      memberCount={1}
      onToggleStar={vi.fn()}
      onPlanWeek={vi.fn()}
      onAddTask={vi.fn()}
      onEdit={vi.fn()}
      onManage={vi.fn()}
      onDelete={vi.fn()}
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe("GoalDetailHeader", () => {
  it("shows the health reason and two separate progress bars", () => {
    renderHeader()
    expect(screen.getByText(/deadline has passed/)).toBeTruthy()
    expect(
      screen.getByRole("progressbar", { name: "Tasks (3/3)" }).getAttribute("aria-valuenow"),
    ).toBe("100")
    expect(
      screen
        .getByRole("progressbar", { name: "Outcome (key results)" })
        .getAttribute("aria-valuenow"),
    ).toBe("40")
  })

  it("offers Mark complete when tasks are done and the deadline has passed", () => {
    const { onToggleComplete } = renderHeader()
    fireEvent.click(screen.getByRole("button", { name: "Mark complete" }))
    expect(onToggleComplete).toHaveBeenCalledOnce()
  })

  it("offers Update key result otherwise", () => {
    const { onUpdateKeyResult } = renderHeader({
      taskProgress: { completed: 1, total: 3 },
      health: { status: "at_risk", reason: "Progress is 30% behind the expected pace." },
    })
    fireEvent.click(screen.getByRole("button", { name: "Update key result" }))
    expect(onUpdateKeyResult).toHaveBeenCalledOnce()
  })
})

describe("getHealthAction", () => {
  it("offers nothing when on track or completed", () => {
    const base = { tasksDone: false, deadlinePassed: false }
    expect(getHealthAction({ ...base, status: "on_track", isCompleted: false })).toBeNull()
    expect(getHealthAction({ ...base, status: "blocked", isCompleted: true })).toBeNull()
  })
})
