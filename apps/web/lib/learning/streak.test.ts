import { describe, expect, it } from "vitest"

import { computeLearningStreak, localDateKey } from "./streak"

const NOW = new Date(2026, 11, 11, 12) // 11 Dec 2026, local noon
const day = (daysAgo: number) =>
  localDateKey(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - daysAgo))
const days = (...ago: number[]) => ago.map(day)

describe("computeLearningStreak", () => {
  it("is zero with no activity", () => {
    expect(computeLearningStreak([], NOW)).toEqual({
      streakDays: 0,
      activityToday: false,
      restDaysUsed: 0,
    })
  })

  it("counts consecutive days including today", () => {
    expect(computeLearningStreak(days(0, 1, 2), NOW)).toMatchObject({
      streakDays: 3,
      activityToday: true,
      restDaysUsed: 0,
    })
  })

  it("keeps the streak while today isn't studied yet", () => {
    expect(computeLearningStreak(days(1, 2), NOW).streakDays).toBe(2)
  })

  it("forgives one missed day between study days", () => {
    expect(computeLearningStreak(days(0, 2, 3), NOW)).toMatchObject({
      streakDays: 3,
      restDaysUsed: 1,
    })
  })

  it("forgives a missed yesterday when today isn't studied yet", () => {
    expect(computeLearningStreak(days(2, 3), NOW)).toMatchObject({
      streakDays: 2,
      restDaysUsed: 1,
    })
  })

  it("ends the streak on two missed days in a row", () => {
    expect(computeLearningStreak(days(0, 3, 4), NOW).streakDays).toBe(1)
  })

  it("allows at most one rest day in any seven days", () => {
    // Missed days 2 and 5 are three days apart: only the newer is forgiven.
    expect(computeLearningStreak(days(0, 1, 3, 4, 6, 7), NOW)).toMatchObject({
      streakDays: 4,
      restDaysUsed: 1,
    })
    // Missed days 1 and 8 are seven days apart: both are forgiven.
    const long = days(0, 2, 3, 4, 5, 6, 7, 9)
    expect(computeLearningStreak(long, NOW)).toMatchObject({ streakDays: 8, restDaysUsed: 2 })
  })
})
