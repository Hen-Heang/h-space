"use client"

import { useQuery } from "@tanstack/react-query"

import { achievementsApi } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"

export const achievementSummaryQueryKey = (userId?: string | null) =>
  ["achievements", "summary", userId] as const

/**
 * XP, level and badges. One cache entry shared by Progress › Stats,
 * Progress › Achievements and the header's level badge, so switching tabs
 * doesn't fetch the summary again.
 */
export function useAchievementSummary() {
  const userId = getUserId()
  return useQuery({
    queryKey: achievementSummaryQueryKey(userId),
    queryFn: () => achievementsApi.getSummary(),
    enabled: userId != null,
  })
}
