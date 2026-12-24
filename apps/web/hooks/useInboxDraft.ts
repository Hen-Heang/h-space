"use client"

import { useSyncExternalStore } from "react"

import { getUserId } from "@/lib/auth-store"
import type { InboxItemType } from "@/lib/inbox"

/** What is written in the Inbox field but not added yet. */
export interface InboxDraft {
  text: string
  itemType: InboxItemType
}

export const EMPTY_DRAFT: InboxDraft = { text: "", itemType: "idea" }

// In memory only: a reload starts empty, and so does another account.
let draft = EMPTY_DRAFT
let owner: string | null = null
const listeners = new Set<() => void>()

const read = (userId: string | null) => (owner === userId ? draft : EMPTY_DRAFT)

function write(userId: string | null, next: InboxDraft) {
  draft = next
  owner = userId
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/**
 * The draft outlives the Inbox page. Leaving the page loses nothing, not even
 * when a save fails after that: the text waits in the field.
 */
export function useInboxDraft() {
  const userId = getUserId()
  const current = useSyncExternalStore(
    subscribe,
    () => read(userId),
    () => EMPTY_DRAFT,
  )
  const setDraft = (change: (current: InboxDraft) => InboxDraft) =>
    write(userId, change(read(userId)))
  return [current, setDraft] as const
}
