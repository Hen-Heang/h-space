"use client"

import { useSyncExternalStore } from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DAILY_REVIEW_CAP_OPTIONS,
  DEFAULT_DAILY_REVIEW_CAP,
  readDailyCap,
  VOCAB_QUEUE_EVENT,
  writeDailyCap,
} from "@/lib/vocab-queue"

function subscribe(callback: () => void) {
  window.addEventListener(VOCAB_QUEUE_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(VOCAB_QUEUE_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

// Learning setting: how many vocabulary reviews make up "today". The rest of a
// large backlog waits behind "Catch up". Stored on this device (localStorage).
export function DailyReviewCapCard() {
  const cap = useSyncExternalStore(subscribe, readDailyCap, () => DEFAULT_DAILY_REVIEW_CAP)
  const options = Array.from(new Set<number>([...DAILY_REVIEW_CAP_OPTIONS, cap])).sort(
    (a, b) => a - b,
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily vocabulary reviews</CardTitle>
        <CardDescription>
          Words beyond this number stay in your queue under &ldquo;Catch up&rdquo;. Saved on this
          device.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <label className="space-y-2 text-sm font-medium">
          <span className="block text-xs font-medium text-muted-foreground">Reviews per day</span>
          <select
            className="h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/60 sm:max-w-xs"
            value={cap}
            onChange={(event) => writeDailyCap(Number(event.target.value))}
          >
            {options.map((value) => (
              <option key={value} value={value}>
                {value}
                {value === DEFAULT_DAILY_REVIEW_CAP ? " (default)" : ""}
              </option>
            ))}
          </select>
        </label>
      </CardContent>
    </Card>
  )
}
