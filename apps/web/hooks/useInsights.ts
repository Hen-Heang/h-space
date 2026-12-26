"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { insightsApi } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"
import {
  completedTasksByGoal,
  learningTimeEvidence,
  summarizeWeekActivity,
  weekWindow,
} from "@/lib/insights"
import { todayInAppTimezone } from "@/lib/task-status"

/** Prefix for every week query — invalidate it when a task's completion changes. */
export const WEEK_INSIGHTS_KEY = "insights-week"

/**
 * One week of activity for Insights and Home's "This week": the seven days
 * ending today (`weeksAgo` steps back whole weeks), in the planning timezone.
 *
 * `known` is false while loading and after a failure — callers must not show
 * the placeholder zeros as real zeros.
 */
export function useWeekInsights(weeksAgo = 0) {
  const userId = getUserId()
  // The window only changes when the Seoul day does.
  const todayYmd = todayInAppTimezone()
  const window = useMemo(
    () => weekWindow(new Date(), weeksAgo),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recomputed per civil day
    [todayYmd, weeksAgo],
  )

  const { data, isPending, isError, isSuccess, refetch } = useQuery({
    queryKey: [WEEK_INSIGHTS_KEY, userId, window.startYmd],
    queryFn: () => insightsApi.getWeek(window),
    enabled: userId != null,
    staleTime: 60_000,
  })

  const summary = useMemo(() => {
    const activity = summarizeWeekActivity(data?.activity ?? [], window)
    return {
      activity,
      timeEvidence: learningTimeEvidence(activity),
      tasks: completedTasksByGoal(data?.completedTasks ?? []),
      vocabReviews: data?.vocabReviews ?? 0,
      correctionReviews: data?.correctionReviews ?? 0,
    }
  }, [data, window])

  return { window, ...summary, loading: isPending, error: isError, known: isSuccess, refetch }
}

/** Corrections due for review, as a count. `known` as in `useVocabDueCount`. */
export function useCorrectionsDueCount() {
  const userId = getUserId()
  const { data, isPending, isSuccess } = useQuery({
    queryKey: ["corrections-due-count", userId],
    queryFn: insightsApi.getCorrectionsDueCount,
    enabled: userId != null,
    staleTime: 60_000,
  })
  return { dueCount: data ?? 0, loading: isPending, known: isSuccess }
}
