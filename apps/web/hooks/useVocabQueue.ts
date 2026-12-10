"use client"

import { useSyncExternalStore } from "react"

import {
  DAILY_CAP_STORAGE_KEY,
  DEFAULT_DAILY_REVIEW_CAP,
  readDailyCap,
  readReviewedToday,
  REVIEWED_TODAY_STORAGE_KEY,
  selectReviewQueue,
  VOCAB_QUEUE_EVENT,
  type ReviewQueueSplit,
} from "@/lib/vocab-queue"

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === DAILY_CAP_STORAGE_KEY ||
      event.key === REVIEWED_TODAY_STORAGE_KEY
    ) {
      callback()
    }
  }
  window.addEventListener(VOCAB_QUEUE_EVENT, callback)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(VOCAB_QUEUE_EVENT, callback)
    window.removeEventListener("storage", onStorage)
  }
}

// Primitive snapshots (numbers) so useSyncExternalStore compares by value.
const useCap = () =>
  useSyncExternalStore(subscribe, readDailyCap, () => DEFAULT_DAILY_REVIEW_CAP)
const useReviewedToday = () => useSyncExternalStore(subscribe, readReviewedToday, () => 0)

/** Today's queue vs catch-up, from the true due count and the daily cap. */
export function useVocabQueue(dueCount: number): ReviewQueueSplit & {
  cap: number
  reviewedToday: number
} {
  const cap = useCap()
  const reviewedToday = useReviewedToday()
  return { ...selectReviewQueue({ dueCount, reviewedToday, cap }), cap, reviewedToday }
}
