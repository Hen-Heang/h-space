import { describe, expect, it } from "vitest"

import { pickNextLesson, type TrackLessons } from "./next-lesson"

type L = { id: string; completed: boolean }
const lessons = (prefix: string, done: boolean[]): L[] =>
  done.map((completed, i) => ({ id: `${prefix}-${i + 1}`, completed }))

function tracks(survival: boolean[], alphabet: boolean[], grammar: boolean[]): TrackLessons<L>[] {
  return [
    { track: "survival", label: "Survival", lessons: lessons("survival", survival) },
    { track: "alphabet", label: "Alphabet", lessons: lessons("alpha", alphabet) },
    { track: "grammar", label: "Grammar", lessons: lessons("grammar", grammar) },
  ]
}

describe("pickNextLesson", () => {
  it("starts a new learner on the first survival lesson", () => {
    const picked = pickNextLesson(tracks([false, false], [false], [false]))
    expect(picked?.track.track).toBe("survival")
    expect(picked?.next?.id).toBe("survival-1")
  })

  it("moves to the first unfinished lesson of the next track in learning order", () => {
    const picked = pickNextLesson(tracks([true, true], [true, true], [true, false, false]))
    expect(picked?.track.label).toBe("Grammar")
    expect(picked?.next?.id).toBe("grammar-2")
  })

  it("reports the last track with no next lesson when everything is done", () => {
    const picked = pickNextLesson(tracks([true], [true], [true, true]))
    expect(picked?.track.track).toBe("grammar")
    expect(picked?.next).toBeUndefined()
  })

  it("returns nothing when there are no lessons at all", () => {
    expect(pickNextLesson(tracks([], [], []))).toBeUndefined()
  })
})
