"use client"

import { useSyncExternalStore } from "react"

import { getAppDayKey, subscribeToAppDay } from "@/lib/app-day"

/**
 * Renders the component again when a new day starts, so a "today" it works
 * out while rendering doesn't stay on yesterday in an app left open overnight.
 *
 * Call it for that effect alone, or use the returned key (it changes once per
 * day) as an effect dependency.
 */
export function useAppDay(): string {
  return useSyncExternalStore(subscribeToAppDay, getAppDayKey, getAppDayKey)
}
