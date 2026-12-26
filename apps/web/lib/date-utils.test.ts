import { describe, expect, it } from "vitest"

import {
  endOfLocalDay,
  endOfLocalMonth,
  endOfLocalWeek,
  formatRangeLabel,
  localRangeFor,
  resolveRangeBounds,
  shiftAnchorDate,
  startOfLocalDay,
  startOfLocalMonth,
  startOfLocalWeek,
  toLocalDateString,
} from "./date-utils"

describe("toLocalDateString", () => {
  it("formats as YYYY-MM-DD", () => {
    expect(toLocalDateString(new Date(2026, 6, 5))).toBe("2026-07-05")
  })

  it("pads single-digit month/day", () => {
    expect(toLocalDateString(new Date(2026, 0, 9))).toBe("2026-01-09")
  })
})

describe("startOfLocalDay / endOfLocalDay", () => {
  it("returns local midnight and the last millisecond of the day", () => {
    const d = new Date(2026, 6, 15, 14, 30, 0)
    expect(startOfLocalDay(d).getHours()).toBe(0)
    expect(startOfLocalDay(d).getDate()).toBe(15)
    expect(endOfLocalDay(d).getDate()).toBe(15)
    expect(endOfLocalDay(d).getHours()).toBe(23)
  })
})

describe("startOfLocalWeek / endOfLocalWeek", () => {
  it("starts on Sunday and ends on Saturday", () => {
    // 2026-07-15 is a Wednesday
    const d = new Date(2026, 6, 15)
    const start = startOfLocalWeek(d)
    const end = endOfLocalWeek(d)
    expect(start.getDay()).toBe(0)
    expect(end.getDay()).toBe(6)
    expect(start.getDate()).toBe(12)
    expect(end.getDate()).toBe(18)
  })
})

describe("startOfLocalMonth / endOfLocalMonth", () => {
  it("spans the full calendar month", () => {
    const d = new Date(2026, 1, 10) // February 2026 (28 days, not a leap year)
    expect(startOfLocalMonth(d).getDate()).toBe(1)
    expect(endOfLocalMonth(d).getDate()).toBe(28)
  })
})

describe("localRangeFor", () => {
  it("returns the day range for granularity=day", () => {
    const d = new Date(2026, 6, 15)
    const { start, end } = localRangeFor(d, "day")
    expect(start.getDate()).toBe(15)
    expect(end.getDate()).toBe(15)
  })

  it("returns the week range for granularity=week", () => {
    const d = new Date(2026, 6, 15)
    const { start, end } = localRangeFor(d, "week")
    expect(start.getDay()).toBe(0)
    expect(end.getDay()).toBe(6)
  })

  it("returns the month range for granularity=month", () => {
    const d = new Date(2026, 6, 15)
    const { start, end } = localRangeFor(d, "month")
    expect(start.getDate()).toBe(1)
    expect(end.getMonth()).toBe(6)
  })
})

describe("shiftAnchorDate", () => {
  it("shifts by one day", () => {
    expect(shiftAnchorDate(new Date(2026, 6, 15), "day", 1).getDate()).toBe(16)
    expect(shiftAnchorDate(new Date(2026, 6, 15), "day", -1).getDate()).toBe(14)
  })

  it("shifts by one week", () => {
    expect(shiftAnchorDate(new Date(2026, 6, 15), "week", 1).getDate()).toBe(22)
  })

  it("shifts by one month", () => {
    expect(shiftAnchorDate(new Date(2026, 6, 15), "month", 1).getMonth()).toBe(7)
  })
})

describe("formatRangeLabel", () => {
  const now = new Date(2026, 6, 15)

  it("labels today and yesterday specially for day granularity", () => {
    expect(formatRangeLabel(now, "day", now)).toBe("Today")
    expect(formatRangeLabel(new Date(2026, 6, 14), "day", now)).toBe("Yesterday")
  })

  it("falls back to a short date for other days", () => {
    expect(formatRangeLabel(new Date(2026, 6, 1), "day", now)).toContain("Jul")
  })

  it("labels a week as a start–end range", () => {
    expect(formatRangeLabel(now, "week", now)).toMatch(/–/)
  })

  it("labels a month as 'Month Year'", () => {
    expect(formatRangeLabel(now, "month", now)).toBe("July 2026")
  })
})

describe("resolveRangeBounds", () => {
  it("turns a single day into the whole local day, not the instant at its midnight", () => {
    const bounds = resolveRangeBounds({ from: "2026-12-26", to: "2026-12-26" })
    const from = new Date(bounds.fromIso)
    const to = new Date(bounds.toIso)
    expect(from.getTime()).toBe(new Date(2026, 11, 26).getTime())
    // One millisecond short of a full day: the Evening review's window.
    expect(to.getTime() - from.getTime()).toBe(24 * 60 * 60 * 1000 - 1)
    expect(bounds.fromDate).toBe("2026-12-26")
    expect(bounds.toDate).toBe("2026-12-26")
  })

  it("includes the last day of a week given as days", () => {
    const bounds = resolveRangeBounds({ from: "2026-12-20", to: "2026-12-26" })
    // Something logged at 21:00 on the last day is inside the range.
    const lateOnLastDay = new Date(2026, 11, 26, 21, 0).toISOString()
    expect(lateOnLastDay <= bounds.toIso).toBe(true)
    expect(lateOnLastDay >= bounds.fromIso).toBe(true)
    expect(bounds.fromDate).toBe("2026-12-20")
    expect(bounds.toDate).toBe("2026-12-26")
  })

  it("keeps instants as they are and gives day columns their local days", () => {
    const start = new Date(2026, 11, 26)
    const end = new Date(2026, 11, 26, 23, 59, 59, 999)
    const bounds = resolveRangeBounds({ from: start.toISOString(), to: end.toISOString() })
    expect(bounds.fromIso).toBe(start.toISOString())
    expect(bounds.toIso).toBe(end.toISOString())
    // Not the UTC date of the instant, which can be the day before.
    expect(bounds.fromDate).toBe("2026-12-26")
    expect(bounds.toDate).toBe("2026-12-26")
  })
})
