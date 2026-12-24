"use client"

import { useQueryClient } from "@tanstack/react-query"

import { LoadError } from "@/components/ui/load-error"

/**
 * Shown instead of a review when part of its data couldn't be loaded. A review
 * is made of counts, and with data missing they are wrong, not low: "0 tasks"
 * would look like a free day.
 */
export function ReviewLoadError() {
  const queryClient = useQueryClient()
  return (
    <LoadError
      title="Couldn't load this review"
      onRetry={() =>
        void queryClient.refetchQueries({
          type: "active",
          predicate: (query) => query.state.status === "error",
        })
      }
    />
  )
}
