"use client"

import { useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { useAiEnabled } from "@/components/providers/ai-features"
import { AI_ONLY_MISSION_TYPES } from "@/lib/learning/mission-engine"
import { missionsApi, type DailyMission } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"

// Query key factory so any caller can invalidate/read the cached mission.
export const dailyMissionQueryKey = (userId?: string | null) => ["daily-mission", userId] as const

async function fetchTodayMission(aiEnabled: boolean): Promise<DailyMission> {
  const created = await missionsApi.getOrCreateToday(aiEnabled)
  const refreshed = await missionsApi.refreshProgress()
  return refreshed ?? created
}

/**
 * A mission saved while AI was on can hold steps that cannot run now. Hide
 * those instead of showing a dead step (the saved rows are left untouched).
 */
export function withoutAiOnlySteps(mission: DailyMission, aiEnabled: boolean): DailyMission {
  if (aiEnabled) return mission
  const items = mission.items.filter((i) => !AI_ONLY_MISSION_TYPES.has(i.type))
  if (items.length === mission.items.length) return mission
  return { ...mission, items }
}

/**
 * Today's mission (`kori_daily_missions`), generated once per Korea-calendar
 * day by `lib/learning/mission-engine.ts` and re-checked against real
 * evidence on every read (`missionsApi.refreshProgress`) — never marked
 * complete just because a page opened. Same shape as `useVocab`/`useStreak`
 * so `/home` and `/practice` can share this cache instead of each fetching
 * their own copy.
 */
export function useDailyMission() {
  const userId = getUserId()
  const queryClient = useQueryClient()
  const key = dailyMissionQueryKey(userId)
  const aiEnabled = useAiEnabled()

  const { data, isPending, isError } = useQuery({
    queryKey: key,
    queryFn: () => fetchTodayMission(aiEnabled),
    enabled: userId != null,
  })

  const refreshMission = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: key })
  }, [queryClient, key])

  return {
    mission: data ? withoutAiOnlySteps(data, aiEnabled) : null,
    loading: isPending,
    error: isError,
    refreshMission,
  }
}
