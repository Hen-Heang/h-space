import { toLocalDateString } from "@/lib/date-utils"
import { todayInAppTimezone } from "@/lib/task-status"

// The day the open app is showing.
//
// Screens work out "today" while they render, and an app left open overnight
// has no reason to render again: it kept yesterday's date and tasks until the
// user changed tabs. This store notices the new day. `useAppDay` renders the
// screens again and `NewDayRefresh` loads their data again.

/** No tap or key press for this long means nobody is in the middle of something. */
export const IDLE_MS = 5 * 60_000

/** How often the open app looks at the clock. */
export const CHECK_EVERY_MS = 60_000

/** Longer than a tap takes, from press to click. */
export const TAP_MS = 500

export interface AppDay {
  /** Changes when the date does, in either calendar the app uses. */
  key: string
  /** The last tap or key press, in epoch milliseconds. */
  lastUsedAt: number
}

/** The device's date plus Seoul's, which goal planning uses (lib/task-status.ts). */
export function dayKeyAt(now: Date): string {
  return `${toLocalDateString(now)} ${todayInAppTimezone(now)}`
}

/**
 * The state after a look at the clock (`used: false`) or after a tap or key
 * press (`used: true`).
 *
 * A new day waits until the app has been left alone for `IDLE_MS`. So the
 * first look in the morning shows the new day at once, but someone still busy
 * at midnight doesn't have the screen change under their hands.
 */
export function nextAppDay(current: AppDay, now: Date, used: boolean): AppDay {
  const leftAlone = now.getTime() - current.lastUsedAt >= IDLE_MS
  return {
    key: leftAlone ? dayKeyAt(now) : current.key,
    lastUsedAt: used ? now.getTime() : current.lastUsedAt,
  }
}

// ── Store ───────────────────────────────────────────────────────────────────

let current: AppDay | null = null
let timer: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()

const tellScreens = () => listeners.forEach((listener) => listener())

function update(used: boolean) {
  if (!current) return
  const next = nextAppDay(current, new Date(), used)
  const isNewDay = next.key !== current.key
  current = next
  if (!isNewDay) return
  // A press that starts the day isn't a click yet. If a list moved now, the
  // click could land on another item, such as the wrong task's checkbox.
  if (used) setTimeout(tellScreens, TAP_MS)
  else tellScreens()
}

// Nothing changes while the app is hidden. The new day starts when the user
// comes back, so its data is loaded then and not hours earlier.
const look = () => {
  if (document.visibilityState !== "hidden") update(false)
}
const use = () => update(true)
// A click into a window that wasn't in front sends "focus" before the press.
const lookAfterTap = () => setTimeout(look, TAP_MS)

// Capture: a component that stops an event still counts as use.
const USE_EVENTS = ["pointerdown", "keydown"] as const
const USE_OPTIONS = { capture: true, passive: true }

function start() {
  const now = new Date()
  current = { key: dayKeyAt(now), lastUsedAt: now.getTime() }
  document.addEventListener("visibilitychange", look)
  window.addEventListener("focus", lookAfterTap)
  USE_EVENTS.forEach((event) => window.addEventListener(event, use, USE_OPTIONS))
  timer = setInterval(look, CHECK_EVERY_MS)
}

function stop() {
  current = null
  document.removeEventListener("visibilitychange", look)
  window.removeEventListener("focus", lookAfterTap)
  USE_EVENTS.forEach((event) => window.removeEventListener(event, use, USE_OPTIONS))
  clearInterval(timer)
}

export function subscribeToAppDay(listener: () => void): () => void {
  if (listeners.size === 0) start()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) stop()
  }
}

export function getAppDayKey(): string {
  return current?.key ?? dayKeyAt(new Date())
}
