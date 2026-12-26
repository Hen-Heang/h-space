// "This week" — the pure half of Insights, Home's weekly strip and the MCP
// get_weekly_progress tool. One window and one set of sums, so the three can't
// disagree. No Supabase and no React here: callers fetch, this adds up.
//
// A week is the seven civil days ending today (or `weeksAgo` weeks earlier) in
// the planning timezone. Rolling, not Monday-to-Sunday, so the view is never
// empty on a Monday morning.
import { TZDate } from "@date-fns/tz"

import { APP_TIMEZONE, todayInAppTimezone } from "@/lib/task-status"

export const WEEK_DAYS = 7

/**
 * `kori_activity_log.feature` values that are learning. The log also times
 * Inbox, Habits, Recovery and the journal; those are app usage, not practice,
 * and must not be reported as "minutes practiced".
 */
export const LEARNING_FEATURES: ReadonlySet<string> = new Set([
  "practice",
  "vocab",
  "foundations",
  "phrasebook",
  "reading",
  "listening",
  "interview",
  "scenarios",
  "korean_coach",
  "chat",
])

/** `kori_skill_events.source_feature` written once per graded card. */
export const VOCAB_REVIEW_SOURCE = "vocab_srs"
export const CORRECTION_REVIEW_SOURCE = "corrections_srs"

const pad = (n: number) => String(n).padStart(2, "0")

/** `key` moved by `days` civil days. */
export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number)
  const moved = new Date(Date.UTC(y, m - 1, d + days))
  return `${moved.getUTCFullYear()}-${pad(moved.getUTCMonth() + 1)}-${pad(moved.getUTCDate())}`
}

/** The instant a civil day starts in `timeZone`, as an ISO string. */
export function startOfDateKeyIso(key: string, timeZone = APP_TIMEZONE): string {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(new TZDate(y, m - 1, d, timeZone).getTime()).toISOString()
}

export interface WeekWindow {
  /** First and last civil day, inclusive. */
  startYmd: string
  endYmd: string
  /** All seven days, oldest first. */
  days: string[]
  /** `created_at >= fromIso and created_at < toIso` covers exactly these days. */
  fromIso: string
  toIso: string
  /** Whether the window ends today. */
  isCurrent: boolean
}

export function weekWindow(
  now: Date = new Date(),
  weeksAgo = 0,
  timeZone = APP_TIMEZONE,
): WeekWindow {
  const back = Math.max(0, Math.trunc(weeksAgo))
  const endYmd = shiftDateKey(todayInAppTimezone(now, timeZone), -back * WEEK_DAYS)
  const startYmd = shiftDateKey(endYmd, -(WEEK_DAYS - 1))
  return {
    startYmd,
    endYmd,
    days: Array.from({ length: WEEK_DAYS }, (_, i) => shiftDateKey(startYmd, i)),
    fromIso: startOfDateKeyIso(startYmd, timeZone),
    toIso: startOfDateKeyIso(shiftDateKey(endYmd, 1), timeZone),
    isCurrent: back === 0,
  }
}

/** A fixed Sunday–Saturday week in the planning timezone. */
export interface ReflectionWeek {
  /** Sunday and Saturday, inclusive. */
  startYmd: string
  endYmd: string
  fromIso: string
  toIso: string
}

/**
 * The fixed week a reflection belongs to: the Sunday–Saturday week (the app's
 * week, as on the calendar) that holds the window's last day.
 *
 * The numbers on Insights cover a rolling seven days, so that window cannot
 * say which reflection is "this week's": one written on a Saturday would be
 * found again — and overwritten — in the following Friday's window. Every
 * rolling window maps to exactly one fixed week, and windows a week apart map
 * to consecutive ones, so each week keeps its own answers.
 */
export function reflectionWeek(
  window: Pick<WeekWindow, "endYmd">,
  timeZone = APP_TIMEZONE,
): ReflectionWeek {
  const [y, m, d] = window.endYmd.split("-").map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  const startYmd = shiftDateKey(window.endYmd, -weekday)
  const endYmd = shiftDateKey(startYmd, WEEK_DAYS - 1)
  return {
    startYmd,
    endYmd,
    fromIso: startOfDateKeyIso(startYmd, timeZone),
    toIso: startOfDateKeyIso(shiftDateKey(endYmd, 1), timeZone),
  }
}

/** Rows asked for per request when a week's rows are read page by page. */
export const WEEK_READ_PAGE_SIZE = 1000
/** A ceiling far above one person's week, so a paging bug cannot loop forever. */
export const WEEK_READ_MAX_ROWS = 20_000

/**
 * Reads every page of a query. PostgREST caps one response (1,000 rows by
 * default), and every practice action logs an activity row, so one unpaged
 * select would silently undercount a busy week. Pages until one comes back
 * empty and advances by the rows actually returned, so it stays correct
 * whatever the project's row cap is. The first error stops the read.
 */
export async function collectPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>,
  { pageSize = WEEK_READ_PAGE_SIZE, maxRows = WEEK_READ_MAX_ROWS } = {},
): Promise<{ rows: T[]; error: unknown }> {
  const rows: T[] = []
  while (rows.length < maxRows) {
    const { data, error } = await fetchPage(rows.length, rows.length + pageSize - 1)
    if (error) return { rows, error }
    const page = Array.isArray(data) ? (data as T[]) : []
    if (page.length === 0) break
    rows.push(...page)
  }
  return { rows, error: null }
}

export interface ActivityLogRow {
  feature: string | null
  duration_ms: number | null
  created_at: string
}

export interface WeekDayActivity {
  date: string
  /** Minutes in learning features, from rows that recorded a duration. */
  learningMinutes: number
  /** Minutes across every feature — what `get_weekly_progress` always reported. */
  totalMinutes: number
  /** Any learning row that day, timed or not. */
  practiced: boolean
}

export interface WeekActivity {
  days: WeekDayActivity[]
  learningMinutes: number
  totalMinutes: number
  /** Days with at least one learning row. */
  practiceDays: number
  /** Learning rows that recorded time, and those that recorded none. */
  timedLearningRows: number
  untimedLearningRows: number
}

/**
 * What a zero means. `none`: nothing was logged. `untimed`: practice happened
 * but no row carried a duration (actions log a zero-length row; time is only
 * written when a page is left, and short visits are dropped). `timed`: real
 * minutes were recorded.
 */
export type LearningTimeEvidence = "none" | "untimed" | "timed"

export function learningTimeEvidence(activity: WeekActivity): LearningTimeEvidence {
  if (activity.timedLearningRows > 0) return "timed"
  return activity.untimedLearningRows > 0 ? "untimed" : "none"
}

export function summarizeWeekActivity(
  rows: ActivityLogRow[],
  window: WeekWindow,
  timeZone = APP_TIMEZONE,
): WeekActivity {
  const byDay = new Map(
    window.days.map((date) => [date, { learningMs: 0, totalMs: 0, practiced: false }]),
  )
  let timedLearningRows = 0
  let untimedLearningRows = 0

  for (const row of rows) {
    const day = byDay.get(todayInAppTimezone(new Date(row.created_at), timeZone))
    // Outside the seven days: a caller's query bound was looser than the window.
    if (!day) continue
    const ms = Math.max(0, row.duration_ms ?? 0)
    day.totalMs += ms
    if (row.feature != null && LEARNING_FEATURES.has(row.feature)) {
      day.learningMs += ms
      day.practiced = true
      if (ms > 0) timedLearningRows += 1
      else untimedLearningRows += 1
    }
  }

  const days = window.days.map((date) => {
    const day = byDay.get(date)!
    return {
      date,
      learningMinutes: Math.round(day.learningMs / 60_000),
      totalMinutes: Math.round(day.totalMs / 60_000),
      practiced: day.practiced,
    }
  })
  return {
    days,
    learningMinutes: days.reduce((sum, d) => sum + d.learningMinutes, 0),
    totalMinutes: days.reduce((sum, d) => sum + d.totalMinutes, 0),
    practiceDays: days.filter((d) => d.practiced).length,
    timedLearningRows,
    untimedLearningRows,
  }
}

/** A completed task, dated by when it was last written (see below). */
export interface CompletedTaskRow {
  id: string
  goal_id: string | null
  updated_at: string | null
}

/**
 * Tasks completed in the window, per goal. `tasks` has no completion
 * timestamp, so a completed task is dated by `updated_at` — the moment it was
 * ticked, unless it was edited afterwards. It is never dated by its due date
 * or creation date.
 */
export function completedTasksByGoal(rows: CompletedTaskRow[]): {
  total: number
  byGoal: Map<string, number>
  withoutGoal: number
} {
  const byGoal = new Map<string, number>()
  let withoutGoal = 0
  for (const row of rows) {
    if (row.goal_id) byGoal.set(row.goal_id, (byGoal.get(row.goal_id) ?? 0) + 1)
    else withoutGoal += 1
  }
  return { total: rows.length, byGoal, withoutGoal }
}

/** "Dec 20 – Dec 26" for a window, in English like the rest of the app. */
export function formatWeekRange(window: Pick<WeekWindow, "startYmd" | "endYmd">): string {
  const label = (key: string) => {
    const [y, m, d] = key.split("-").map(Number)
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })
  }
  return `${label(window.startYmd)} – ${label(window.endYmd)}`
}

// ── Daily practice session ────────────────────────────────────────────────

/** How much of the review backlog one sitting shows. The backlog itself is untouched. */
export const DAILY_VOCAB_SESSION = 10
export const DAILY_CORRECTION_SESSION = 3

export interface PracticeSessionPlan {
  /** Cards in today's sitting: the due count, capped. */
  vocab: number
  corrections: number
  /** Everything due, uncapped — for "view the full backlog". */
  vocabDue: number
  correctionsDue: number
}

export function planPracticeSession(vocabDue: number, correctionsDue: number): PracticeSessionPlan {
  const clean = (n: number) => (Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0)
  const v = clean(vocabDue)
  const c = clean(correctionsDue)
  return {
    vocab: Math.min(v, DAILY_VOCAB_SESSION),
    corrections: Math.min(c, DAILY_CORRECTION_SESSION),
    vocabDue: v,
    correctionsDue: c,
  }
}

/** "45 min", "1h 20m", "2h" — minutes as a person would say them. */
export function formatMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0))
  if (total < 60) return `${total} min`
  const hours = Math.floor(total / 60)
  const rest = total % 60
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

// ── Weekly reflection ────────────────────────────────────────────────────────
//
// Three questions, saved as one ordinary journal entry (kori_journal_entries —
// the table Reflect and MCP's capture_reflection already use), marked with a
// tag. No new table, no new column: "What did I achieve?" is the entry's
// `achievement`, "What was difficult?" its `blocker`, and the next three
// priorities its `content`. The entry shows up in Reflect and the timeline
// like any other.

export const WEEKLY_REFLECTION_TAG = "weekly-reflection"

export const WEEKLY_REFLECTION_QUESTIONS = {
  achieved: "What did I achieve?",
  difficult: "What was difficult?",
  priorities: "What are my next three priorities?",
} as const

export interface WeeklyReflectionValues {
  achieved: string
  difficult: string
  priorities: string
}

export const EMPTY_WEEKLY_REFLECTION: WeeklyReflectionValues = {
  achieved: "",
  difficult: "",
  priorities: "",
}

interface ReflectionEntry {
  occurredAt: string
  tags: string[]
  achievement: string | null
  blocker: string | null
  content: string
}

/**
 * The reflection for the window's fixed week (`reflectionWeek`) among journal
 * entries: the latest tagged one dated inside that week.
 */
export function findWeeklyReflection<T extends ReflectionEntry>(
  entries: readonly T[],
  window: Pick<WeekWindow, "endYmd">,
): T | null {
  const week = reflectionWeek(window)
  const inWeek = entries.filter(
    (entry) =>
      entry.tags.includes(WEEKLY_REFLECTION_TAG) &&
      entry.occurredAt >= week.fromIso &&
      entry.occurredAt < week.toIso,
  )
  if (inWeek.length === 0) return null
  return inWeek.reduce((latest, entry) => (entry.occurredAt > latest.occurredAt ? entry : latest))
}

export function reflectionValuesFromEntry(entry: ReflectionEntry | null): WeeklyReflectionValues {
  if (!entry) return EMPTY_WEEKLY_REFLECTION
  return {
    achieved: entry.achievement ?? "",
    difficult: entry.blocker ?? "",
    priorities: entry.content ?? "",
  }
}

export function isReflectionEmpty(values: WeeklyReflectionValues): boolean {
  return !values.achieved.trim() && !values.difficult.trim() && !values.priorities.trim()
}

/**
 * The journal entry for a week's reflection, filed under the window's fixed
 * week (`reflectionWeek`). Written during that week it is dated now; written
 * later it is dated the week's last moment, so it stays inside the week it
 * describes.
 */
export function reflectionToJournalInput(
  values: WeeklyReflectionValues,
  window: Pick<WeekWindow, "endYmd">,
  now: Date = new Date(),
) {
  const week = reflectionWeek(window)
  const lastMoment = new Date(new Date(week.toIso).getTime() - 1)
  const occurredAt = now.getTime() < lastMoment.getTime() ? now : lastMoment
  return {
    occurredAt: occurredAt.toISOString(),
    title: `Weekly reflection · ${formatWeekRange(week)}`,
    achievement: values.achieved.trim() || null,
    blocker: values.difficult.trim() || null,
    content: values.priorities.trim(),
    tags: [WEEKLY_REFLECTION_TAG],
  }
}

/** How far back Insights lets you step (and MCP's `weeksAgo` accepts). */
export const MAX_WEEKS_BACK = 52

/** `?week=` on /insights: a whole number of weeks back, 0 when absent or odd. */
export function parseWeeksAgo(raw: string | null | undefined): number {
  if (raw == null || !/^\d{1,3}$/.test(raw)) return 0
  return Math.min(MAX_WEEKS_BACK, Number(raw))
}
