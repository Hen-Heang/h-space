"use client"

import { useQueryClient, type Query } from "@tanstack/react-query"
import { useEffect, useRef } from "react"

import { useAppDay } from "@/hooks/useAppDay"
import type { DailyStudyPlan } from "@/lib/daily-study-plan"

/**
 * The weekday study plan holds a running timer. Loading the new day's plan
 * would drop it, so a plan in use stays until the user opens the page again.
 */
function holdsRunningTimer(query: Query): boolean {
  if (query.queryKey[0] !== "daily-study-plan") return false
  const plan = query.state.data as DailyStudyPlan | undefined
  return plan?.activities.some((activity) => activity.status === "active") ?? false
}

/**
 * Loads the data again when a new day starts in an app that stayed open:
 * today's tasks, due reviews, the daily mission and streaks all belong to a
 * date. This is the one automatic refresh besides opening a screen; queries
 * still don't refetch on focus. Nothing remounts, so typed text stays.
 */
export function NewDayRefresh() {
  const queryClient = useQueryClient()
  const day = useAppDay()
  const loadedFor = useRef(day)

  useEffect(() => {
    if (loadedFor.current === day) return
    loadedFor.current = day
    void queryClient.invalidateQueries({ predicate: (query) => !holdsRunningTimer(query) })
  }, [day, queryClient])

  return null
}
