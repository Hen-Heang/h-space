import { dateKeyInTimeZone } from "@/lib/date-key"

// Daily review cap for vocabulary. A big backlog (thousands of due cards) is
// split into "Today" (at most `cap` reviews, minus what was already done
// today) and "Catch up" (everything else that is due). The cap lives in
// localStorage (no migration needed); so does the reviewed-today counter.

// 10 since Hengo V2 (2026-12-26; was 20): a sitting you can finish. A cap the
// learner already chose is stored and wins; only the default changed.
export const DEFAULT_DAILY_REVIEW_CAP = 10
export const MIN_DAILY_REVIEW_CAP = 5
export const MAX_DAILY_REVIEW_CAP = 200
export const DAILY_REVIEW_CAP_OPTIONS = [10, 20, 30, 50, 100] as const

export const DAILY_CAP_STORAGE_KEY = "hspace:vocab:daily-review-cap"
export const REVIEWED_TODAY_STORAGE_KEY = "hspace:vocab:reviewed-today"
export const VOCAB_QUEUE_EVENT = "hspace:vocab-queue-change"

export interface ReviewQueueSplit {
  /** Reviews to do today: min(due, cap - already reviewed today). */
  todayCount: number
  /** Due cards beyond today's allowance. */
  catchUpCount: number
  /** True when the daily allowance is used up but more cards are due. */
  capReached: boolean
}

/** Pure selector: split the due backlog into today's queue and catch-up. */
export function selectReviewQueue({
  dueCount,
  reviewedToday = 0,
  cap = DEFAULT_DAILY_REVIEW_CAP,
}: {
  dueCount: number
  reviewedToday?: number
  cap?: number
}): ReviewQueueSplit {
  const due = Math.max(0, Math.floor(Number.isFinite(dueCount) ? dueCount : 0))
  const allowance = Math.max(0, clampDailyCap(cap) - Math.max(0, Math.floor(reviewedToday)))
  const todayCount = Math.min(due, allowance)
  const catchUpCount = due - todayCount
  return { todayCount, catchUpCount, capReached: allowance === 0 && due > 0 }
}

export function clampDailyCap(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(n)) return DEFAULT_DAILY_REVIEW_CAP
  return Math.min(MAX_DAILY_REVIEW_CAP, Math.max(MIN_DAILY_REVIEW_CAP, Math.round(n)))
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(VOCAB_QUEUE_EVENT))
}

export function readDailyCap(): number {
  const raw = storage()?.getItem(DAILY_CAP_STORAGE_KEY)
  return raw == null ? DEFAULT_DAILY_REVIEW_CAP : clampDailyCap(raw)
}

export function writeDailyCap(cap: number): void {
  storage()?.setItem(DAILY_CAP_STORAGE_KEY, String(clampDailyCap(cap)))
  notify()
}

export function readReviewedToday(now: Date = new Date()): number {
  try {
    const raw = storage()?.getItem(REVIEWED_TODAY_STORAGE_KEY)
    if (!raw) return 0
    const parsed = JSON.parse(raw) as { date?: unknown; count?: unknown }
    if (parsed.date !== dateKeyInTimeZone(now)) return 0
    const count = Number(parsed.count)
    return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0
  } catch {
    return 0
  }
}

export function recordReviewedToday(now: Date = new Date()): void {
  const count = readReviewedToday(now) + 1
  storage()?.setItem(
    REVIEWED_TODAY_STORAGE_KEY,
    JSON.stringify({ date: dateKeyInTimeZone(now), count }),
  )
  notify()
}
