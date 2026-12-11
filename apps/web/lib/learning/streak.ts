// The learning streak, forgiving one missed day a week: a single missed day
// between two study days is a "rest day" and doesn't end the streak, as long
// as the previous rest day was at least seven days earlier. Rest days aren't
// counted as study days. Pure: callers pass local YYYY-MM-DD activity dates.

export type LearningStreak = {
  /** Study days in the current streak (rest days not counted). */
  streakDays: number
  activityToday: boolean
  /** Missed days the streak forgave. */
  restDaysUsed: number
}

/** Local calendar date, YYYY-MM-DD. */
export function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function daysBefore(from: Date, days: number): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() - days)
  return localDateKey(d)
}

export function computeLearningStreak(
  activityDates: Iterable<string>,
  now: Date = new Date(),
): LearningStreak {
  const studied = new Set(activityDates)
  const activityToday = studied.has(localDateKey(now))
  // A streak survives a missing "today" (you haven't practiced yet).
  const startOffset = activityToday ? 0 : 1

  let streakDays = 0
  let restDaysUsed = 0
  let lastRest = Number.NEGATIVE_INFINITY
  // Bounded: every step either counts a study day or uses a rest day.
  const limit = startOffset + studied.size * 2 + 2
  for (let offset = startOffset; offset < limit; offset += 1) {
    if (studied.has(daysBefore(now, offset))) {
      streakDays += 1
      continue
    }
    const studiedDayBefore = studied.has(daysBefore(now, offset + 1))
    if (studiedDayBefore && offset - lastRest >= 7) {
      lastRest = offset
      restDaysUsed += 1
      continue
    }
    break
  }
  return { streakDays, activityToday, restDaysUsed }
}
