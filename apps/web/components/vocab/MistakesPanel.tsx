"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { MistakeNotebook } from "@/components/korean-coach/MistakeNotebook"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Skeleton } from "@/components/ui/skeleton"
import { getUserId } from "@/lib/auth-store"
import { getApiErrorMessage, koreanCoachApi, type KoreanCoachMistake } from "@/lib/api"

export const coachMistakesQueryKey = (userId: string | null) =>
  ["korean-coach", "mistakes", userId] as const

/**
 * The Learning Library's Mistakes filter: the saved corrections from Korean
 * Coach (`kori_korean_coach_mistakes` through `koreanCoachApi`). Same notebook
 * the old `/korean-coach/mistakes` page showed, now read through one query key.
 */
export function MistakesPanel({ query }: { query: string }) {
  const userId = getUserId()
  const queryClient = useQueryClient()
  const key = coachMistakesQueryKey(userId)
  const [actionError, setActionError] = useState("")
  const { data, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: koreanCoachApi.listMistakes,
    enabled: userId != null,
  })

  function patch(update: (current: KoreanCoachMistake[]) => KoreanCoachMistake[]) {
    queryClient.setQueryData<KoreanCoachMistake[]>(key, (current) => update(current ?? []))
  }

  async function updateMastered(id: string, mastered: boolean) {
    setActionError("")
    try {
      await koreanCoachApi.updateMistake(id, { mastered })
      patch((current) => current.map((m) => (m.id === id ? { ...m, mastered } : m)))
    } catch (cause) {
      setActionError(getApiErrorMessage(cause, "The mastered status could not be updated."))
    }
  }

  async function remove(id: string) {
    setActionError("")
    try {
      await koreanCoachApi.deleteMistake(id)
      patch((current) => current.filter((m) => m.id !== id))
    } catch (cause) {
      setActionError(getApiErrorMessage(cause, "The saved mistake could not be deleted."))
    }
  }

  async function practiceAgain(id: string) {
    try {
      await koreanCoachApi.updateMistake(id, { incrementReview: true })
    } catch {
      // Navigation to practice remains useful even if this optional counter fails.
    }
  }

  const loadError = error ? getApiErrorMessage(error, "Saved mistakes could not be loaded.") : ""

  return (
    <div className="space-y-4">
      {(loadError || actionError) && <ErrorBanner>{loadError || actionError}</ErrorBanner>}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      ) : (
        <MistakeNotebook
          mistakes={data ?? []}
          onMasteredChange={updateMastered}
          onDelete={remove}
          onPracticeAgain={practiceAgain}
          query={query}
        />
      )}
    </div>
  )
}
