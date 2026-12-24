/** @vitest-environment jsdom */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { TAP_MS, dayKeyAt, getAppDayKey, nextAppDay, subscribeToAppDay } from "./app-day"

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** December 2026, in the device's own time zone. */
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute)

describe("dayKeyAt", () => {
  it("stays the same during the day and changes with the device's date", () => {
    expect(dayKeyAt(at(24, 9))).toBe(dayKeyAt(at(24, 8)))
    expect(dayKeyAt(at(25, 8))).not.toBe(dayKeyAt(at(24, 8)))
  })

  it("also changes when only Seoul's date does, because goal plans follow that one", () => {
    // Midnight in Seoul, whatever the device's time zone is.
    const before = dayKeyAt(new Date("2026-12-24T14:59:00Z"))
    const after = dayKeyAt(new Date("2026-12-24T15:01:00Z"))
    expect(after).not.toBe(before)
  })
})

describe("nextAppDay", () => {
  const lastUsed = (time: Date) => ({ key: dayKeyAt(at(24, 20)), lastUsedAt: time.getTime() })

  it("starts the new day at the first look after a night", () => {
    const next = nextAppDay(lastUsed(at(24, 23)), at(25, 7), false)
    expect(next.key).toBe(dayKeyAt(at(25, 7)))
  })

  it("starts it at the first tap too, when no look came before", () => {
    const next = nextAppDay(lastUsed(at(24, 23)), at(25, 7), true)
    expect(next.key).toBe(dayKeyAt(at(25, 7)))
  })

  it("waits while someone is still busy at midnight", () => {
    // Typing at 23:58 and 00:02: the screen must not change under their hands.
    const typing = nextAppDay(lastUsed(at(24, 23, 58)), at(25, 0, 2), true)
    expect(typing.key).toBe(dayKeyAt(at(24, 20)))

    const stillClose = nextAppDay(typing, at(25, 0, 6), false)
    expect(stillClose.key).toBe(dayKeyAt(at(24, 20)))

    const leftAlone = nextAppDay(stillClose, at(25, 0, 7), false)
    expect(leftAlone.key).toBe(dayKeyAt(at(25, 0, 7)))
  })
})

describe("the open app", () => {
  let visibility: DocumentVisibilityState = "visible"
  let stopListening = () => {}

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(at(24, 21))
    visibility = "visible"
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility)
  })
  afterEach(() => {
    stopListening()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  const listen = () => {
    const onNewDay = vi.fn()
    stopListening = subscribeToAppDay(onNewDay)
    return onNewDay
  }
  const show = (state: DocumentVisibilityState) => {
    visibility = state
    document.dispatchEvent(new Event("visibilitychange"))
  }

  it("notices the new day when it's left open overnight", () => {
    const onNewDay = listen()
    vi.advanceTimersByTime(2 * HOUR)
    expect(onNewDay).not.toHaveBeenCalled()

    vi.advanceTimersByTime(8 * HOUR)
    expect(onNewDay).toHaveBeenCalledTimes(1)
    expect(getAppDayKey()).toBe(dayKeyAt(at(25, 7)))
  })

  it("waits until the user is back when it was in the background", () => {
    const onNewDay = listen()
    show("hidden")
    vi.advanceTimersByTime(10 * HOUR)
    expect(onNewDay).not.toHaveBeenCalled()

    show("visible")
    expect(onNewDay).toHaveBeenCalledTimes(1)
  })

  it("doesn't switch while keys are pressed across midnight, only afterwards", () => {
    vi.setSystemTime(at(24, 23, 50))
    const onNewDay = listen()
    for (let i = 0; i < 5; i += 1) {
      vi.advanceTimersByTime(4 * MINUTE)
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }))
    }
    expect(new Date().getDate()).toBe(25)
    expect(onNewDay).not.toHaveBeenCalled()

    vi.advanceTimersByTime(6 * MINUTE)
    expect(onNewDay).toHaveBeenCalledTimes(1)
  })

  it("lets the first tap of the day finish before anything on the screen moves", () => {
    const onNewDay = listen()
    // A sleeping laptop: the clock moves on, but no timer runs.
    vi.setSystemTime(at(25, 7))
    window.dispatchEvent(new Event("pointerdown"))
    vi.advanceTimersByTime(TAP_MS - 1)
    expect(onNewDay).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onNewDay).toHaveBeenCalledTimes(1)
  })

  it("also waits for a click that brings the window to the front", () => {
    const onNewDay = listen()
    vi.setSystemTime(at(25, 7))
    // The browser sends "focus" first and the press right after it.
    window.dispatchEvent(new Event("focus"))
    expect(onNewDay).not.toHaveBeenCalled()
    window.dispatchEvent(new Event("pointerdown"))
    expect(onNewDay).not.toHaveBeenCalled()

    vi.advanceTimersByTime(TAP_MS)
    expect(onNewDay).toHaveBeenCalledTimes(1)
  })

  it("notices the new day when the window comes to the front without a click", () => {
    const onNewDay = listen()
    vi.setSystemTime(at(25, 7))
    window.dispatchEvent(new Event("focus"))
    vi.advanceTimersByTime(TAP_MS)
    expect(onNewDay).toHaveBeenCalledTimes(1)
  })

  it("stops its timer when no screen listens any more", () => {
    listen()
    expect(vi.getTimerCount()).toBe(1)
    stopListening()
    expect(vi.getTimerCount()).toBe(0)
  })
})
