import { describe, expect, it } from "vitest"

import {
  collectPages,
  DAILY_CORRECTION_SESSION,
  DAILY_VOCAB_SESSION,
  WEEKLY_REFLECTION_TAG,
  completedTasksByGoal,
  findWeeklyReflection,
  formatMinutes,
  formatWeekRange,
  isReflectionEmpty,
  parseWeeksAgo,
  reflectionToJournalInput,
  reflectionValuesFromEntry,
  reflectionWeek,
  learningTimeEvidence,
  planPracticeSession,
  shiftDateKey,
  startOfDateKeyIso,
  summarizeWeekActivity,
  weekWindow,
  type ActivityLogRow,
} from "@/lib/insights"

// 10:00 on Saturday 26 Dec 2026 in Seoul.
const NOW = new Date("2026-12-26T01:00:00.000Z")

const row = (created_at: string, feature: string, duration_ms: number | null): ActivityLogRow => ({
  created_at,
  feature,
  duration_ms,
})

describe("weekWindow", () => {
  it("is the seven Seoul days ending today", () => {
    const w = weekWindow(NOW)
    expect(w.startYmd).toBe("2026-12-20")
    expect(w.endYmd).toBe("2026-12-26")
    expect(w.days).toHaveLength(7)
    expect(w.days[0]).toBe("2026-12-20")
    expect(w.isCurrent).toBe(true)
  })

  it("starts at midnight in Seoul, not at the current time of day", () => {
    const w = weekWindow(NOW)
    // 00:00 on Dec 20 in Seoul is 15:00 UTC on Dec 19.
    expect(w.fromIso).toBe("2026-12-19T15:00:00.000Z")
    // Exclusive end: 00:00 on Dec 27 in Seoul.
    expect(w.toIso).toBe("2026-12-26T15:00:00.000Z")
  })

  it("M16: uses the Seoul day even when UTC is still on the previous one", () => {
    // 00:30 on Dec 27 in Seoul is 15:30 UTC on Dec 26.
    expect(weekWindow(new Date("2026-12-26T15:30:00.000Z")).endYmd).toBe("2026-12-27")
  })

  it("steps back whole weeks", () => {
    const w = weekWindow(NOW, 1)
    expect(w.startYmd).toBe("2026-12-13")
    expect(w.endYmd).toBe("2026-12-19")
    expect(w.isCurrent).toBe(false)
    expect(formatWeekRange(w)).toBe("Dec 13 – Dec 19")
  })

  it("moves date keys across month and year ends", () => {
    expect(shiftDateKey("2026-12-31", 1)).toBe("2027-01-01")
    expect(shiftDateKey("2027-03-01", -1)).toBe("2027-02-28")
    expect(startOfDateKeyIso("2027-01-01")).toBe("2026-12-31T15:00:00.000Z")
  })
})

describe("summarizeWeekActivity (L09)", () => {
  const window = weekWindow(NOW)

  it("counts learning minutes only from learning features", () => {
    const activity = summarizeWeekActivity(
      [
        row("2026-12-25T02:00:00.000Z", "vocab", 10 * 60_000),
        row("2026-12-25T03:00:00.000Z", "practice", 5 * 60_000),
        // Time in the planner is app usage, not practice.
        row("2026-12-25T04:00:00.000Z", "inbox", 30 * 60_000),
      ],
      window,
    )
    expect(activity.learningMinutes).toBe(15)
    expect(activity.totalMinutes).toBe(45)
    expect(activity.practiceDays).toBe(1)
    expect(learningTimeEvidence(activity)).toBe("timed")
  })

  it("keeps the oldest day whole — rows from before the current time of day count", () => {
    // 00:30 on Dec 20 in Seoul: the first half hour of the window.
    const activity = summarizeWeekActivity(
      [row("2026-12-19T15:30:00.000Z", "reading", 20 * 60_000)],
      window,
    )
    expect(activity.days[0]).toMatchObject({ date: "2026-12-20", learningMinutes: 20 })
  })

  it("buckets by the Seoul day, so late-evening UTC lands on the next day", () => {
    // 16:00 UTC on Dec 24 is 01:00 on Dec 25 in Seoul.
    const activity = summarizeWeekActivity(
      [row("2026-12-24T16:00:00.000Z", "vocab", 60_000)],
      window,
    )
    expect(activity.days.find((d) => d.practiced)?.date).toBe("2026-12-25")
  })

  it("tells practice without recorded time apart from no practice", () => {
    const untimed = summarizeWeekActivity(
      [row("2026-12-24T02:00:00.000Z", "vocab", 0), row("2026-12-25T02:00:00.000Z", "vocab", 0)],
      window,
    )
    expect(untimed.learningMinutes).toBe(0)
    expect(untimed.practiceDays).toBe(2)
    expect(learningTimeEvidence(untimed)).toBe("untimed")

    const none = summarizeWeekActivity([], window)
    expect(none.practiceDays).toBe(0)
    expect(learningTimeEvidence(none)).toBe("none")
    expect(none.days.every((d) => d.learningMinutes === 0 && !d.practiced)).toBe(true)
  })

  it("ignores rows outside the window and tolerates missing values", () => {
    const activity = summarizeWeekActivity(
      [
        row("2026-12-01T02:00:00.000Z", "vocab", 60_000),
        row("2026-12-25T02:00:00.000Z", "vocab", null),
        { created_at: "2026-12-25T02:00:00.000Z", feature: null, duration_ms: 60_000 },
      ],
      window,
    )
    expect(activity.learningMinutes).toBe(0)
    expect(activity.totalMinutes).toBe(1)
    expect(activity.untimedLearningRows).toBe(1)
  })
})

describe("completedTasksByGoal", () => {
  it("groups completed tasks by goal and counts personal tasks apart", () => {
    const result = completedTasksByGoal([
      { id: "1", goal_id: "a", updated_at: "2026-12-25T02:00:00.000Z" },
      { id: "2", goal_id: "a", updated_at: "2026-12-25T03:00:00.000Z" },
      { id: "3", goal_id: "b", updated_at: "2026-12-24T03:00:00.000Z" },
      { id: "4", goal_id: null, updated_at: "2026-12-24T03:00:00.000Z" },
    ])
    expect(result.total).toBe(4)
    expect(result.byGoal.get("a")).toBe(2)
    expect(result.byGoal.get("b")).toBe(1)
    expect(result.withoutGoal).toBe(1)
  })
})

describe("planPracticeSession (L02, L06, L07)", () => {
  it("caps a large backlog to one sitting without changing the backlog", () => {
    const plan = planPracticeSession(1810, 42)
    expect(plan).toEqual({
      vocab: DAILY_VOCAB_SESSION,
      corrections: DAILY_CORRECTION_SESSION,
      vocabDue: 1810,
      correctionsDue: 42,
    })
  })

  it("shows the real count when fewer are due than the cap", () => {
    expect(planPracticeSession(4, 1)).toMatchObject({ vocab: 4, corrections: 1 })
  })

  it("L06: nothing due is zero, and bad input is never a number of cards", () => {
    expect(planPracticeSession(0, 0)).toMatchObject({ vocab: 0, corrections: 0 })
    expect(planPracticeSession(Number.NaN, -3)).toEqual({
      vocab: 0,
      corrections: 0,
      vocabDue: 0,
      correctionsDue: 0,
    })
  })
})

describe("weekly reflection", () => {
  const window = weekWindow(NOW)
  const answers = {
    achieved: "  Shipped the import screen  ",
    difficult: "",
    priorities: "Tests\nDocs\nRelease",
  }

  it("becomes one tagged journal entry, dated now for the current week", () => {
    const input = reflectionToJournalInput(answers, window, NOW)
    expect(input).toEqual({
      occurredAt: NOW.toISOString(),
      title: "Weekly reflection · Dec 20 – Dec 26",
      achievement: "Shipped the import screen",
      blocker: null,
      content: "Tests\nDocs\nRelease",
      tags: [WEEKLY_REFLECTION_TAG],
    })
  })

  it("is dated inside the week it describes when written later", () => {
    const lastWeek = weekWindow(NOW, 1)
    const input = reflectionToJournalInput(answers, lastWeek, NOW)
    expect(input.occurredAt >= lastWeek.fromIso).toBe(true)
    expect(input.occurredAt < lastWeek.toIso).toBe(true)
    expect(input.title).toBe("Weekly reflection · Dec 13 – Dec 19")
  })

  it("is found again by tag and date — the latest one in the week", () => {
    const entry = (occurredAt: string, tags: string[], achievement: string) => ({
      occurredAt,
      tags,
      achievement,
      blocker: null,
      content: "",
    })
    const entries = [
      entry("2026-12-22T03:00:00.000Z", [WEEKLY_REFLECTION_TAG], "earlier"),
      entry("2026-12-25T03:00:00.000Z", [WEEKLY_REFLECTION_TAG, "work"], "latest"),
      // An ordinary journal entry in the same week.
      entry("2026-12-25T09:00:00.000Z", ["journal"], "not a reflection"),
      // A reflection from the week before.
      entry("2026-12-15T03:00:00.000Z", [WEEKLY_REFLECTION_TAG], "old"),
    ]
    expect(findWeeklyReflection(entries, window)?.achievement).toBe("latest")
    expect(findWeeklyReflection(entries, weekWindow(NOW, 1))?.achievement).toBe("old")
    expect(findWeeklyReflection(entries, weekWindow(NOW, 5))).toBeNull()
  })

  it("belongs to a fixed Sunday–Saturday week, not the rolling seven days", () => {
    // Wednesday: the numbers cover Dec 17–23, the reflection is Dec 20–26's.
    const wednesday = weekWindow(new Date("2026-12-23T03:00:00.000Z"))
    expect(wednesday.startYmd).toBe("2026-12-17")
    expect(reflectionWeek(wednesday)).toMatchObject({
      startYmd: "2026-12-20",
      endYmd: "2026-12-26",
      fromIso: "2026-12-19T15:00:00.000Z",
      toIso: "2026-12-26T15:00:00.000Z",
    })
    // Every day of that week names the same week; Sunday starts the next.
    for (const day of ["2026-12-20", "2026-12-23", "2026-12-26"]) {
      expect(reflectionWeek({ endYmd: day }).startYmd).toBe("2026-12-20")
    }
    expect(reflectionWeek({ endYmd: "2026-12-27" }).startYmd).toBe("2026-12-27")
    // A week back is the week before, whatever the weekday.
    expect(reflectionWeek(weekWindow(new Date("2026-12-23T03:00:00.000Z"), 1)).startYmd).toBe(
      "2026-12-13",
    )
  })

  it("a later week never picks up, or overwrites, an earlier week's reflection", () => {
    const saved = {
      ...reflectionToJournalInput(answers, window, NOW),
      achievement: "written on Dec 26",
    }
    // Still this week's while the week lasts…
    expect(findWeeklyReflection([saved], window)?.achievement).toBe("written on Dec 26")
    // …but not on Jan 1, whose rolling window (Dec 26 – Jan 1) contains its date.
    const janFirst = weekWindow(new Date("2027-01-01T03:00:00.000Z"))
    expect(janFirst.startYmd).toBe("2026-12-26")
    expect(saved.occurredAt >= janFirst.fromIso && saved.occurredAt < janFirst.toIso).toBe(true)
    expect(findWeeklyReflection([saved], janFirst)).toBeNull()
    expect(
      reflectionToJournalInput(answers, janFirst, new Date("2027-01-01T03:00:00.000Z")).title,
    ).toBe("Weekly reflection · Dec 27 – Jan 2")
    // Stepping back a week from Jan 1 finds it again.
    expect(findWeeklyReflection([saved], weekWindow(new Date("2027-01-01T03:00:00.000Z"), 1))).toBe(
      saved,
    )
  })

  it("written mid-week it is titled for the fixed week and dated now", () => {
    const now = new Date("2026-12-23T03:00:00.000Z")
    const input = reflectionToJournalInput(answers, weekWindow(now), now)
    expect(input.title).toBe("Weekly reflection · Dec 20 – Dec 26")
    expect(input.occurredAt).toBe(now.toISOString())
  })

  it("round-trips the three answers through a journal entry", () => {
    const input = reflectionToJournalInput(answers, window, NOW)
    expect(reflectionValuesFromEntry(input)).toEqual({
      achieved: "Shipped the import screen",
      difficult: "",
      priorities: "Tests\nDocs\nRelease",
    })
    expect(reflectionValuesFromEntry(null)).toEqual({ achieved: "", difficult: "", priorities: "" })
  })

  it("treats whitespace-only answers as empty", () => {
    expect(isReflectionEmpty({ achieved: " ", difficult: "\n", priorities: "" })).toBe(true)
    expect(isReflectionEmpty(answers)).toBe(false)
  })
})

describe("display helpers", () => {
  it("formats minutes the way a person says them", () => {
    expect(formatMinutes(0)).toBe("0 min")
    expect(formatMinutes(45)).toBe("45 min")
    expect(formatMinutes(60)).toBe("1h")
    expect(formatMinutes(80)).toBe("1h 20m")
    expect(formatMinutes(Number.NaN)).toBe("0 min")
    expect(formatMinutes(-5)).toBe("0 min")
  })

  it("reads ?week= as a bounded whole number", () => {
    expect(parseWeeksAgo(null)).toBe(0)
    expect(parseWeeksAgo("3")).toBe(3)
    expect(parseWeeksAgo("999")).toBe(52)
    expect(parseWeeksAgo("-1")).toBe(0)
    expect(parseWeeksAgo("1.5")).toBe(0)
    expect(parseWeeksAgo("abc")).toBe(0)
  })
})

describe("collectPages", () => {
  const pager = (total: number, cap: number) => {
    const calls: Array<[number, number]> = []
    const all = Array.from({ length: total }, (_, i) => i)
    return {
      calls,
      fetchPage: (from: number, to: number) => {
        calls.push([from, to])
        // The server returns at most `cap` rows whatever range was asked for.
        return Promise.resolve({ data: all.slice(from, Math.min(to + 1, from + cap)), error: null })
      },
    }
  }

  it("reads past the first page until one comes back empty", async () => {
    const { fetchPage, calls } = pager(2350, 1000)
    const { rows, error } = await collectPages<number>(fetchPage)
    expect(error).toBeNull()
    expect(rows).toHaveLength(2350)
    expect(new Set(rows).size).toBe(2350)
    expect(calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
      [2350, 3349],
    ])
  })

  it("stays correct when the server's row cap is below the page size", async () => {
    const { fetchPage } = pager(1200, 500)
    const { rows } = await collectPages<number>(fetchPage)
    expect(rows).toHaveLength(1200)
    expect(new Set(rows).size).toBe(1200)
  })

  it("stops at the first error and reports it", async () => {
    const failure = new Error("boom")
    let call = 0
    const { rows, error } = await collectPages<number>(() =>
      Promise.resolve(
        call++ === 0 ? { data: [1, 2], error: null } : { data: null, error: failure },
      ),
    )
    expect(rows).toEqual([1, 2])
    expect(error).toBe(failure)
  })

  it("never loops past the ceiling", async () => {
    let calls = 0
    const { rows } = await collectPages<number>(
      () => {
        calls++
        return Promise.resolve({ data: [1, 2, 3], error: null })
      },
      { pageSize: 3, maxRows: 9 },
    )
    expect(rows).toHaveLength(9)
    expect(calls).toBe(3)
  })
})
