// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"

import {
  clampDailyCap,
  DEFAULT_DAILY_REVIEW_CAP,
  readDailyCap,
  readReviewedToday,
  recordReviewedToday,
  selectReviewQueue,
  writeDailyCap,
} from "./vocab-queue"

describe("selectReviewQueue", () => {
  it("caps today at the default 20 and leaves the rest as catch-up", () => {
    expect(selectReviewQueue({ dueCount: 1972 })).toEqual({
      todayCount: 20,
      catchUpCount: 1952,
      capReached: false,
    })
  })

  it("shows everything today when the backlog is below the cap", () => {
    expect(selectReviewQueue({ dueCount: 7, cap: 20 })).toEqual({
      todayCount: 7,
      catchUpCount: 0,
      capReached: false,
    })
  })

  it("subtracts reviews already done today", () => {
    const split = selectReviewQueue({ dueCount: 100, reviewedToday: 15, cap: 20 })
    expect(split.todayCount).toBe(5)
    expect(split.catchUpCount).toBe(95)
  })

  it("flags the cap as reached and moves all due cards to catch-up", () => {
    expect(selectReviewQueue({ dueCount: 50, reviewedToday: 25, cap: 20 })).toEqual({
      todayCount: 0,
      catchUpCount: 50,
      capReached: true,
    })
  })

  it("handles nothing due and bad input", () => {
    expect(selectReviewQueue({ dueCount: 0 })).toEqual({
      todayCount: 0,
      catchUpCount: 0,
      capReached: false,
    })
    expect(selectReviewQueue({ dueCount: Number.NaN }).todayCount).toBe(0)
    expect(selectReviewQueue({ dueCount: -4 }).catchUpCount).toBe(0)
  })

  it("respects a custom cap", () => {
    expect(selectReviewQueue({ dueCount: 500, cap: 50 }).todayCount).toBe(50)
  })
})

describe("clampDailyCap", () => {
  it("clamps and falls back to the default", () => {
    expect(clampDailyCap(1)).toBe(5)
    expect(clampDailyCap(9999)).toBe(200)
    expect(clampDailyCap("abc")).toBe(DEFAULT_DAILY_REVIEW_CAP)
    expect(clampDailyCap(30)).toBe(30)
  })
})

describe("storage helpers", () => {
  beforeEach(() => window.localStorage.clear())

  it("defaults the cap to 20 and persists changes", () => {
    expect(readDailyCap()).toBe(20)
    writeDailyCap(50)
    expect(readDailyCap()).toBe(50)
  })

  it("counts reviews per day and resets on a new day", () => {
    const day1 = new Date("2026-12-10T03:00:00Z")
    const day2 = new Date("2026-12-12T03:00:00Z")
    recordReviewedToday(day1)
    recordReviewedToday(day1)
    expect(readReviewedToday(day1)).toBe(2)
    expect(readReviewedToday(day2)).toBe(0)
  })
})
