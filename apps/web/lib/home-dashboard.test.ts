import { describe, expect, it } from "vitest"

import type { Goal } from "@/lib/goals"
import {
  FLASHCARD_REVIEW_HREF,
  flashcardReviewLabel,
  actionableTasks,
  goalTaskProgress,
  selectActiveGoals,
  selectFocusGoal,
  selectSuggestedActions,
} from "@/lib/home-dashboard"
import type { Task } from "@/lib/tasks"

const goal = (overrides: Partial<Goal>): Goal =>
  ({
    id: "g",
    title: "Goal",
    description: "",
    target_date: null,
    status: "active",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    metadata: {},
    user_id: "u",
    outcome_progress: 0,
    health_status: "not_started",
    ...overrides,
  }) as Goal

describe("selectActiveGoals", () => {
  it("drops completed and archived goals", () => {
    const result = selectActiveGoals([
      goal({ id: "a" }),
      goal({ id: "b", status: "completed" }),
      goal({ id: "c", status: "archived" }),
    ])
    expect(result.map((g) => g.id)).toEqual(["a"])
  })

  it("orders starred first, then nearest target date, undated last", () => {
    const result = selectActiveGoals(
      [
        goal({ id: "undated" }),
        goal({ id: "later", target_date: "2026-12-01" }),
        goal({ id: "sooner", target_date: "2026-11-01" }),
        goal({ id: "starred", isStarred: true }),
      ],
      4,
    )
    expect(result.map((g) => g.id)).toEqual(["starred", "sooner", "later", "undated"])
  })

  it("breaks ties by newest created and respects the limit", () => {
    const result = selectActiveGoals(
      [
        goal({ id: "old", created_at: "2026-01-01T00:00:00Z" }),
        goal({ id: "new", created_at: "2026-06-01T00:00:00Z" }),
      ],
      1,
    )
    expect(result.map((g) => g.id)).toEqual(["new"])
  })
})

describe("goalTaskProgress", () => {
  it("returns null without tasks", () => {
    expect(goalTaskProgress(goal({}))).toBeNull()
    expect(
      goalTaskProgress(goal({ taskCounts: { total: 0, completed: 0, incomplete: 0 } })),
    ).toBeNull()
  })

  it("rounds the completion percentage", () => {
    expect(
      goalTaskProgress(goal({ taskCounts: { total: 3, completed: 1, incomplete: 2 } })),
    ).toEqual({ completed: 1, total: 3, pct: 33 })
  })
})

describe("flashcardReviewLabel", () => {
  it("shows the due count only when it is known and positive", () => {
    expect(flashcardReviewLabel(12, true)).toBe("Review flashcards · 12 due")
  })

  it("hides a zero, unknown (loading or failed), or invalid count", () => {
    expect(flashcardReviewLabel(0, true)).toBe("Review flashcards")
    expect(flashcardReviewLabel(0, false)).toBe("Review flashcards")
    expect(flashcardReviewLabel(5, false)).toBe("Review flashcards")
    expect(flashcardReviewLabel(Number.NaN, true)).toBe("Review flashcards")
  })

  it("links into the next due batch on Vocabulary", () => {
    expect(FLASHCARD_REVIEW_HREF).toBe("/vocab?review=session")
  })
})

// ── Current focus (Hengo V2) ─────────────────────────────────────────────────

const TODAY = "2026-12-26"

const task = (overrides: Partial<Task>): Task =>
  ({
    id: "t",
    title: "Task",
    description: "",
    completed: false,
    status: "scheduled",
    start_date: null,
    end_date: null,
    ...overrides,
  }) as Task

describe("selectFocusGoal", () => {
  it("returns nothing when there is no active goal", () => {
    expect(selectFocusGoal([], TODAY)).toBeNull()
    expect(
      selectFocusGoal(
        [goal({ id: "a", status: "completed" }), goal({ id: "b", status: "archived" })],
        TODAY,
      ),
    ).toBeNull()
  })

  it("picks a starred goal over one with more urgent work", () => {
    const focus = selectFocusGoal(
      [
        goal({ id: "urgent", tasks: [task({ id: "u1", end_date: "2026-12-26" })] }),
        goal({ id: "starred", isStarred: true }),
      ],
      TODAY,
    )
    expect(focus?.goal.id).toBe("starred")
    expect(focus?.reason).toBe("starred")
    expect(focus?.next).toBeNull()
  })

  it("never picks a starred goal that is completed or archived", () => {
    const focus = selectFocusGoal(
      [goal({ id: "done", isStarred: true, status: "completed" }), goal({ id: "live" })],
      TODAY,
    )
    expect(focus?.goal.id).toBe("live")
  })

  it("among starred goals, prefers the one with the soonest task", () => {
    const focus = selectFocusGoal(
      [
        goal({ id: "later", isStarred: true, tasks: [task({ id: "a", end_date: "2027-01-20" })] }),
        goal({ id: "sooner", isStarred: true, tasks: [task({ id: "b", end_date: "2026-12-28" })] }),
      ],
      TODAY,
    )
    expect(focus?.goal.id).toBe("sooner")
  })

  it("without a star, prefers a goal with work to do over a nearer deadline", () => {
    const focus = selectFocusGoal(
      [
        goal({ id: "deadline-only", target_date: "2026-12-30" }),
        goal({
          id: "has-work",
          target_date: "2027-06-01",
          tasks: [task({ id: "a", end_date: "2027-01-05" })],
        }),
      ],
      TODAY,
    )
    expect(focus?.goal.id).toBe("has-work")
    expect(focus?.reason).toBe("upcoming_work")
    expect(focus?.next?.task.id).toBe("a")
  })

  it("falls back to the nearest target date, then the newest goal", () => {
    expect(
      selectFocusGoal(
        [
          goal({ id: "far", target_date: "2027-09-01" }),
          goal({ id: "near", target_date: "2027-01-15" }),
          goal({ id: "undated" }),
        ],
        TODAY,
      ),
    ).toMatchObject({ goal: { id: "near" }, reason: "deadline" })

    expect(
      selectFocusGoal(
        [
          goal({ id: "old", created_at: "2026-01-01T00:00:00Z" }),
          goal({ id: "new", created_at: "2026-11-01T00:00:00Z" }),
        ],
        TODAY,
      ),
    ).toMatchObject({ goal: { id: "new" }, reason: "first_active" })
  })

  it("does not count finished or blocked tasks as work to do", () => {
    const focus = selectFocusGoal(
      [
        goal({
          id: "stuck",
          tasks: [
            task({ id: "done", completed: true, status: "completed", end_date: "2026-12-26" }),
            task({ id: "blocked", status: "blocked", end_date: "2026-12-26" }),
          ],
        }),
        goal({ id: "open", tasks: [task({ id: "next", end_date: "2027-02-01" })] }),
      ],
      TODAY,
    )
    expect(focus?.goal.id).toBe("open")
    expect(focus?.next?.task.id).toBe("next")
    expect(focus?.actionableCount).toBe(1)
  })

  it("offers the next task of the focus goal and never a blocked one", () => {
    const focus = selectFocusGoal(
      [
        goal({
          id: "g",
          isStarred: true,
          tasks: [
            task({ id: "blocked", status: "blocked", end_date: "2026-12-20" }),
            task({ id: "later", end_date: "2027-01-10" }),
            task({ id: "soon", end_date: "2026-12-27" }),
          ],
        }),
      ],
      TODAY,
    )
    expect(focus?.next?.task.id).toBe("soon")
  })

  it("is deterministic when everything ties", () => {
    const goals = [goal({ id: "b" }), goal({ id: "a" })]
    expect(selectFocusGoal(goals, TODAY)?.goal.id).toBe("a")
    expect(selectFocusGoal([...goals].reverse(), TODAY)?.goal.id).toBe("a")
  })
})

describe("actionableTasks", () => {
  it("keeps open, unblocked tasks only", () => {
    expect(
      actionableTasks([
        task({ id: "open" }),
        task({ id: "done", completed: true }),
        task({ id: "blocked", status: "blocked" }),
        task({ id: "done-both", completed: true, status: "completed" }),
        // Reopened by a writer that only cleared the boolean: open work.
        task({ id: "reopened", completed: false, status: "completed" }),
      ]).map((t) => t.id),
    ).toEqual(["open", "reopened"])
    expect(actionableTasks(undefined)).toEqual([])
  })
})

describe("selectSuggestedActions", () => {
  const goals = [
    goal({ id: "one", title: "One", tasks: [task({ id: "one-a", end_date: "2027-01-05" })] }),
    goal({
      id: "two",
      title: "Two",
      tasks: [task({ id: "two-a", end_date: "2027-01-02" }), task({ id: "two-b" })],
    }),
    goal({ id: "closed", status: "completed", tasks: [task({ id: "closed-a" })] }),
  ]

  it("suggests one existing task per active goal, focus goal first", () => {
    const result = selectSuggestedActions(goals, TODAY, { focusGoalId: "two" })
    expect(result.map((s) => s.task.id)).toEqual(["two-a", "one-a"])
    expect(result[0]).toMatchObject({ goalId: "two", goalTitle: "Two" })
  })

  it("leaves out tasks already listed as due today, and respects the limit", () => {
    const result = selectSuggestedActions(goals, TODAY, {
      excludeTaskIds: new Set(["two-a"]),
      limit: 1,
      focusGoalId: "two",
    })
    expect(result.map((s) => s.task.id)).toEqual(["two-b"])
    expect(selectSuggestedActions(goals, TODAY, { limit: 0 })).toEqual([])
  })

  it("suggests nothing when no goal has an open task", () => {
    expect(selectSuggestedActions([goal({ id: "empty" })], TODAY)).toEqual([])
  })
})
