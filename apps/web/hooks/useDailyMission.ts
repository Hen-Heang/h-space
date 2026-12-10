"use client"

import { useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { missionsApi } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"

// Query key factory so any caller can invalidate/read the cached mission.
export const dailyMissionQueryKey = (userId?: string | null) => ["daily-mission", userId] as const

/**
 * Today's mission (`kori_daily_missions`), generated once per Korea-calendar
 * day by `lib/learning/mission-engine.ts` and re-checked against real
 * evidence on every read (`missionsApi.getTodayWithProgress`) — never marked
 * complete just because a page opened. Same shape as `useVocab`/`useStreak`
 * so `/home` and `/practice` can share this cache instead of each fetching
 * their own copy.
 */
export function useDailyMission() {
  const userId = getUserId()
  const queryClient = useQueryClient()
  const key = dailyMissionQueryKey(userId)

  const { data, isPending, isError } = useQuery({
    queryKey: key,
    queryFn: missionsApi.getTodayWithProgress,
    enabled: userId != null,
    // One shared entry for /learn, /home and /practice; invalidated by the
    // flows that complete a step (see dailyMissionQueryKey callers).
    staleTime: 60_000,
  })

  const refreshMission = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: key })
  }, [queryClient, key])

  return {
    mission: data ?? null,
    loading: isPending,
    error: isError,
    refreshMission,
  }
}
