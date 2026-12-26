// Civil-date helpers for goal deadlines.
//
// `goals.target_date` holds an instant, written two ways: the web form saves
// the picked day as a local-midnight timestamp (so 28 Feb in Seoul is stored
// as `2027-02-27T15:00:00Z`), and the MCP tools save a bare `YYYY-MM-DD`
// (midnight UTC). Comparing either with `new Date()` gives a different answer
// in the browser and on a UTC server. Everything that asks "is this goal
// overdue?" goes through these two functions instead, so the answer depends
// only on the civil day in the planning timezone.
import { APP_TIMEZONE, todayInAppTimezone } from "@/lib/task-status"

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * The civil day (`YYYY-MM-DD`) a stored goal date falls on in the planning
 * timezone, or null when there is no usable date.
 */
export function goalDateKey(
  raw: string | Date | null | undefined,
  timeZone = APP_TIMEZONE,
): string | null {
  if (raw == null || raw === "") return null
  if (typeof raw === "string" && DATE_ONLY_RE.test(raw.trim())) return raw.trim()
  const instant = raw instanceof Date ? raw : new Date(raw)
  if (Number.isNaN(instant.getTime())) return null
  return todayInAppTimezone(instant, timeZone)
}

const utcMidnight = (key: string): number => {
  const [y, m, d] = key.split("-").map(Number)
  return Date.UTC(y, m - 1, d)
}

/** Whole civil days from `from` to `to` (negative when `to` is earlier). */
export function daysBetweenDateKeys(from: string, to: string): number {
  return Math.round((utcMidnight(to) - utcMidnight(from)) / 86_400_000)
}
