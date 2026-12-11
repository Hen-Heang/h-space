import { describe, expect, it } from "vitest"

import type { LessonExercise } from "./types"
import { isLessonAnswerCorrect, normalizeLessonAnswer } from "./lesson-answer"

const typed = (answer: string, acceptedAnswers?: string[]): LessonExercise => ({
  id: "e1",
  type: "type-answer",
  prompt: "p",
  answer,
  acceptedAnswers,
})

describe("normalizeLessonAnswer", () => {
  it("ignores spacing, punctuation, case, quotes and a leading ending dash", () => {
    expect(normalizeLessonAnswer("  안 먹어요. ")).toBe("안먹어요")
    expect(normalizeLessonAnswer("“Cheon”!")).toBe("cheon")
    expect(normalizeLessonAnswer("-기로")).toBe("기로")
    expect(normalizeLessonAnswer("~는")).toBe("는")
  })

  it("compares Hangul in one Unicode form", () => {
    const decomposed = "기".normalize("NFD")
    expect(decomposed).not.toBe("기")
    expect(normalizeLessonAnswer(decomposed)).toBe("기")
  })
})

describe("isLessonAnswerCorrect", () => {
  it("accepts spacing and punctuation variants of a typed answer", () => {
    expect(isLessonAnswerCorrect(typed("안 먹어요"), "안먹어요")).toBe(true)
    expect(isLessonAnswerCorrect(typed("안 먹어요"), "안 먹어요.")).toBe(true)
    expect(isLessonAnswerCorrect(typed("에"), "-에")).toBe(true)
  })

  it("accepts listed alternatives and still rejects a different word", () => {
    const exercise = typed("여쭤", ["여쭈어"])
    expect(isLessonAnswerCorrect(exercise, "여쭈어")).toBe(true)
    expect(isLessonAnswerCorrect(exercise, "물어")).toBe(false)
  })

  it("rejects blank and missing answers", () => {
    expect(isLessonAnswerCorrect(typed("는"), "   ")).toBe(false)
    expect(isLessonAnswerCorrect(typed("는"), undefined)).toBe(false)
    expect(isLessonAnswerCorrect(typed("는"), ".")).toBe(false)
  })

  it("grades multiple choice by the chosen index", () => {
    const mc: LessonExercise = {
      id: "m",
      type: "multiple-choice",
      prompt: "p",
      options: ["a", "b"],
      answerIndex: 1,
    }
    expect(isLessonAnswerCorrect(mc, 1)).toBe(true)
    expect(isLessonAnswerCorrect(mc, 0)).toBe(false)
    expect(isLessonAnswerCorrect(mc, "1")).toBe(false)
  })
})
