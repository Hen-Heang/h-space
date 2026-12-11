import { describe, expect, it } from "vitest"

import {
  FOUNDATIONS_CURRICULUM_VERSION,
  FOUNDATIONS_SEED,
  seedLessonById,
  seedLessonsByTrack,
} from "./foundations-curriculum"
import {
  GRAMMAR_NEXT_FOUNDATIONS,
  GRAMMAR_NEXT_FOUNDATIONS_VERSION,
} from "./foundations-grammar-next"

describe("Next-step grammar Foundations lessons", () => {
  it("adds grammar 25–28 after every existing grammar lesson", () => {
    const grammar = seedLessonsByTrack("grammar")
    const orders = grammar.map((lesson) => lesson.order)

    expect(grammar.slice(-4).map((lesson) => lesson.id)).toEqual([
      "grammar-25",
      "grammar-26",
      "grammar-27",
      "grammar-28",
    ])
    expect(new Set(orders).size).toBe(orders.length)
    expect(Math.max(...orders.filter((order) => order < 25))).toBe(24)
  })

  it("keeps the earlier lessons (and the progress stored against their IDs) in place", () => {
    for (const id of ["grammar-1", "grammar-18", "grammar-24", "alpha-8", "survival-3"]) {
      expect(seedLessonById(id), id).toBeDefined()
    }
    expect(FOUNDATIONS_SEED.filter((lesson) => lesson.track === "grammar")).toHaveLength(28)
  })

  it("changes the curriculum version so open apps refetch the lesson list", () => {
    expect(FOUNDATIONS_CURRICULUM_VERSION).toContain(`next-${GRAMMAR_NEXT_FOUNDATIONS_VERSION}`)
  })

  it("teaches the patterns the existing lessons were missing", () => {
    const headings = GRAMMAR_NEXT_FOUNDATIONS.flatMap((lesson) =>
      lesson.cards.map((card) => card.hangul),
    )

    for (const pattern of [
      "-기 전에",
      "-(으)ㄴ 후에",
      "-(으)면서",
      "V-는 + N",
      "V-(으)ㄴ + N",
      "V-(으)ㄹ + N",
      "-아/어 보세요",
      "N보다 (더)",
      "-기로 하다",
      "-고 있어요",
      "-(으)ㄹ래요?",
      "N에 대해(서)",
    ]) {
      expect(headings, pattern).toContain(pattern)
    }
  })

  it("does not re-teach a pattern that an earlier lesson already has as a card", () => {
    const earlier = FOUNDATIONS_SEED.filter(
      (lesson) => lesson.order < 25 || lesson.track !== "grammar",
    )
    const earlierHeadings = new Set(
      earlier.flatMap((lesson) => lesson.cards.map((card) => card.hangul)),
    )

    for (const lesson of GRAMMAR_NEXT_FOUNDATIONS) {
      for (const card of lesson.cards) {
        expect(earlierHeadings.has(card.hangul), `${lesson.id}: ${card.hangul}`).toBe(false)
      }
    }
  })

  it("gives every lesson valid teaching and practice content", () => {
    for (const lesson of GRAMMAR_NEXT_FOUNDATIONS) {
      expect(lesson.track, lesson.id).toBe("grammar")
      expect(lesson.cards.length, lesson.id).toBeGreaterThanOrEqual(4)
      expect(lesson.exercises.length, lesson.id).toBeGreaterThanOrEqual(3)

      for (const exercise of lesson.exercises) {
        expect(exercise.id.startsWith(`${lesson.id}-e`), exercise.id).toBe(true)
        expect(exercise.prompt.trim(), exercise.id).not.toBe("")
        if (exercise.type === "multiple-choice") {
          const options = exercise.options ?? []
          const answerIndex = exercise.answerIndex ?? -1
          expect(new Set(options).size, exercise.id).toBe(options.length)
          expect(options.length, exercise.id).toBeGreaterThanOrEqual(2)
          expect(answerIndex, exercise.id).toBeGreaterThanOrEqual(0)
          expect(answerIndex, exercise.id).toBeLessThan(options.length)
        } else {
          // Typed answers are graded by exact (trimmed, case-insensitive) match,
          // so keep them to one short unambiguous piece with no spaces.
          expect(exercise.answer?.trim(), exercise.id).toBeTruthy()
          expect(exercise.answer, exercise.id).not.toMatch(/\s/)
        }
      }
    }
  })
})
