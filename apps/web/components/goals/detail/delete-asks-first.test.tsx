/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { GoalTaskActions } from "@/hooks/useGoalTaskActions"
import type { GoalScheduleRule } from "@/lib/goal-schedule-rules"
import type { Goal } from "@/lib/goals"
import { EMPTY_TASK_FILTERS } from "@/lib/task-views"
import type { Task } from "@/lib/tasks"

// Synthetic goal, task and routine only.
const api = vi.hoisted(() => ({
  removeTask: vi.fn<(id: string) => Promise<void>>(async () => {}),
  removeRule: vi.fn<(id: string) => Promise<void>>(async () => {}),
}))

vi.mock("@/lib/api", () => ({
  tasksApi: { remove: api.removeTask },
  scheduleRulesApi: { remove: api.removeRule },
  goalsApi: {},
  planPhasesApi: {},
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }))
vi.mock("next/dynamic", () => ({ default: () => () => null }))
vi.mock("@/hooks/useMobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/goals/KeyResultsCard", () => ({ KeyResultsCard: () => null }))
vi.mock("./PhaseDialog", () => ({ PhaseDialog: () => null }))
vi.mock("./ScheduleRuleDialog", () => ({ ScheduleRuleDialog: () => null }))

import { PlanTab } from "./PlanTab"
import { ScheduleTab } from "./ScheduleTab"
import { AllTasksView } from "./tasks/AllTasksView"
import { GoalTaskDetailsSheet } from "./tasks/GoalTaskDetailsSheet"

const TODAY = "2026-12-24"

const goal = {
  id: "g1",
  title: "Synthetic goal",
  description: "",
  target_date: null,
  metadata: {},
} as unknown as Goal

const task: Task = {
  id: "t1",
  title: "Draft the outline",
  description: "",
  completed: false,
  user_id: "u1",
  goal_id: "g1",
  start_date: "2026-12-24",
  end_date: "2026-12-24",
  is_anytime: true,
}

const rule = {
  id: "r1",
  goal_id: "g1",
  title: "Morning practice",
  recurrence_type: "daily",
  recurrence_interval: 1,
  start_date: "2026-12-01",
  active: true,
} as unknown as GoalScheduleRule

const noop = () => {}
const removeTask = vi.fn()
const actions = { remove: removeTask } as unknown as GoalTaskActions

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

const question = (name: string) => screen.findByRole("alertdialog", { name })
const answer = (dialog: HTMLElement, name: "Delete" | "Cancel") =>
  fireEvent.click(within(dialog).getByRole("button", { name }))

/** Opens a task row's menu and picks Delete. */
async function deleteFromRowMenu() {
  fireEvent.keyDown(screen.getByLabelText('Actions for "Draft the outline"'), { key: "Enter" })
  fireEvent.click(await screen.findByRole("menuitem", { name: "Delete task" }))
  return question("Delete task")
}

describe("a goal's pages ask before they delete", () => {
  it("a task in the Tasks list", async () => {
    render(
      <AllTasksView
        tasks={[task]}
        context={{ todayYmd: TODAY, phases: [], keyResults: [] }}
        phases={[]}
        keyResults={[]}
        actions={actions}
        filters={EMPTY_TASK_FILTERS}
        onFiltersChange={noop}
        sort="smart"
        onSortChange={noop}
        selectedTaskId={null}
        onOpenTask={noop}
        onAddTask={noop}
      />,
    )

    const dialog = await deleteFromRowMenu()
    expect(dialog.textContent).toContain("Are you sure you want to delete Draft the outline?")
    expect(removeTask).not.toHaveBeenCalled()

    answer(dialog, "Delete")
    expect(removeTask.mock.calls).toEqual([[task]])
  })

  it("a task on the Plan tab", async () => {
    render(
      <PlanTab
        goal={goal}
        goalId="g1"
        tasks={[task]}
        keyResults={[]}
        phases={[]}
        phasesLoading={false}
        todayYmd={TODAY}
        onPhasesChanged={noop}
        onKeyResultsChanged={noop}
        onTasksChanged={noop}
        onAddTask={noop}
      />,
    )

    const dialog = await deleteFromRowMenu()
    expect(api.removeTask).not.toHaveBeenCalled()

    answer(dialog, "Delete")
    await waitFor(() => expect(api.removeTask.mock.calls).toEqual([["t1"]]))
  })

  it("a task from its own sheet, which stays open after Cancel", async () => {
    const onClose = vi.fn()
    render(
      <GoalTaskDetailsSheet
        task={task}
        todayYmd={TODAY}
        phases={[]}
        keyResults={[]}
        actions={actions}
        onClose={onClose}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "Delete task" }))
    answer(await question("Delete task"), "Cancel")
    expect(removeTask).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Delete task" }))
    answer(await question("Delete task"), "Delete")
    expect(removeTask.mock.calls).toEqual([[task]])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("a routine on the Schedule tab", async () => {
    render(
      <ScheduleTab
        goal={goal}
        goalId="g1"
        tasks={[]}
        phases={[]}
        keyResults={[]}
        rules={[rule]}
        rulesLoading={false}
        todayYmd={TODAY}
        onRulesChanged={noop}
        onTasksChanged={noop}
        onGoalChanged={noop}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "Delete Morning practice" }))
    answer(await question("Delete routine"), "Cancel")
    expect(api.removeRule).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Delete Morning practice" }))
    const dialog = await question("Delete routine")
    expect(dialog.textContent).toContain("Sessions it already created are kept.")
    answer(dialog, "Delete")
    await waitFor(() => expect(api.removeRule.mock.calls).toEqual([["r1"]]))
  })
})
