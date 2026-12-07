"use client"

import { useQuery } from "@tanstack/react-query"

import { useAiEnabled } from "@/components/providers/ai-features"
import { reviewApi, type ReviewType } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"

/** One-shot AI summary for a review surface, keyed by the exact context
 * string — a query (not a mutation) so it's cached per day/week's data and
 * doesn't re-hit the model on every re-render or tab revisit. `context` is
 * the already-formatted, bounded text block from lib/review.ts's
 * `format*Context` helpers; empty means the underlying data isn't ready yet. */
export function useReviewSummary(reviewType: ReviewType, context: string) {
  const userId = getUserId()
  // No summary is asked for while API-powered AI is off (SEC-01A); the card
  // then renders nothing instead of an error.
  const aiEnabled = useAiEnabled()
  const wanted = aiEnabled && context.length > 0
  const { data, isPending, isError } = useQuery({
    queryKey: ["review-summary", userId, reviewType, context],
    queryFn: () => reviewApi.summarize(reviewType, context),
    enabled: userId != null && wanted,
    staleTime: 30 * 60 * 1000,
  })

  return {
    summary: data?.summary ?? "",
    focusSuggestion: data?.focusSuggestion ?? "",
    loading: isPending && wanted,
    error: isError && wanted ? "Couldn't generate a summary right now." : "",
  }
}
