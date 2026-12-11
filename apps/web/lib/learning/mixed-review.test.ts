import { describe, expect, it } from "vitest"

import { seedLessonsByTrack } from "@/lib/foundations-curriculum"
import type { LessonDetail } from "@/lib/types"

import { pickMixedReview } from "./mixed-review"

const grammar = seedLessonsByTrack("grammar")

function lessonAt(order: number): LessonDetail {
  const lesson = grammar.find((l) => l.order === order)
  if (!lesson) throw new Error(`no grammar lesson ${order}`)
  return lesson
}

describe("pickMixedReview", () => {
  it("has nothing to mix into the first lesson of a track", () => {
    const first = grammar[0]
    expect(pickMixedReview(grammar, first, "2026-12-11")).toEqual([])
  })

  it("picks questions only from earlier lessons in the same track, oldest first", () => {
    const current = lessonAt(10)
    const picks = pickMixedReview(grammar, current, "2026-12-11")
    expect(picks).toHaveLength(2)
    for (const pick of picks) {
      expect(pick.fromLesson.order).toBeLessThan(current.order)
      const source = grammar.find((l) => l.id === pick.fromLesson.id)
      expect(source?.exercises.map((e) => `review:${source.id}:${e.id}`)).toContain(
        pick.exercise.id,
      )
    }
    expect(picks[0].fromLesson.order).toBeLessThan(picks[1].fromLesson.order)
  })

  it("never repeats a lesson and keeps ids distinct from the lesson's own", () => {
    const current = lessonAt(20)
    const picks = pickMixedReview(grammar, current, "seed", 5)
    const lessons = new Set(picks.map((p) => p.fromLesson.id))
    expect(lessons.size).toBe(picks.length)
    const ownIds = new Set(current.exercises.map((e) => e.id))
    for (const pick of picks) expect(ownIds.has(pick.exercise.id)).toBe(false)
  })

  it("is stable for a seed and varies across seeds", () => {
    const current = lessonAt(20)
    const a = pickMixedReview(grammar, current, "2026-12-11")
    expect(pickMixedReview(grammar, current, "2026-12-11")).toEqual(a)
    const ids = new Set(
      ["a", "b", "c", "d", "e", "f"].map((seed) =>
        pickMixedReview(grammar, current, seed)
          .map((p) => p.exercise.id)
          .join(),
      ),
    )
    expect(ids.size).toBeGreaterThan(1)
  })
})
