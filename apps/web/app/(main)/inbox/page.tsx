"use client"

import { useMemo, useState } from "react"
import { Inbox } from "lucide-react"
import { motion } from "motion/react"

import { GoalsHubNav } from "@/components/goals/hub/GoalsHubNav"
import { InboxComposer } from "@/components/inbox/InboxComposer"
import { InboxFilters } from "@/components/inbox/InboxFilters"
import { InboxItemCard } from "@/components/inbox/InboxItemCard"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { InboxPilotGate } from "@/components/inbox/inbox-pilot-gate"
import { Skeleton } from "@/components/ui/skeleton"
import { useInbox } from "@/hooks/useInbox"
import { useSessionTimer } from "@/hooks/useSessionTimer"
import {
  collectInboxTags,
  filterInboxItems,
  resolveInboxTag,
  visibleInboxItems,
  type InboxFilters as InboxFiltersValue,
  type InboxItem,
} from "@/lib/inbox"
import { containerVariants, itemVariants } from "@/lib/motion"

const UNPROCESSED: InboxFiltersValue = { status: "inbox", type: "all", query: "" }

export default function InboxPage() {
  useSessionTimer("inbox")
  const [filters, setFilters] = useState<InboxFiltersValue>(UNPROCESSED)

  const { items, loading, error, refetch } = useInbox({
    status: filters.status,
    itemType: filters.type,
  })

  const availableTags = useMemo(() => collectInboxTags(items), [items])
  // The Tag select used to be ignored here: only the search text reached the
  // filter. A tag no longer in the list falls back to "All tags".
  const activeTag = resolveInboxTag(filters.tag, availableTags)
  const visible = useMemo(
    () => visibleInboxItems(items, { query: filters.query, tag: activeTag }),
    [items, filters.query, activeTag],
  )

  const inboxCount = items.filter((item) => item.status === "inbox").length

  // A new item must not land where the current filters hide it.
  const showNewItem = (item: InboxItem) =>
    setFilters((current) => (filterInboxItems([item], current).length > 0 ? current : UNPROCESSED))

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-6 pb-16"
    >
      <motion.div variants={itemVariants} className="space-y-3">
        <GoalsHubNav />
        <p className="text-sm text-muted-foreground">
          Saved items waiting to be organized.{" "}
          <span className="font-medium text-foreground tabular-nums">
            {loading ? "…" : inboxCount}
          </span>{" "}
          unprocessed.
        </p>
      </motion.div>

      <motion.div variants={itemVariants}>
        <InboxPilotGate>
          <div className="mb-6 space-y-4">
            <InboxComposer onAdded={showNewItem} />
            <InboxFilters
              value={{ ...filters, tag: activeTag }}
              onChange={setFilters}
              availableTags={availableTags}
            />
          </div>

          {/* One surface, divider rows — not a stack of bordered cards. */}
          {loading ? (
            <div className="app-surface divide-y divide-border px-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-3/4" />
                  <Skeleton className="mt-3 h-3 w-32" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              <span>{error}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <EmptyState
              surface
              icon={Inbox}
              title={items.length === 0 ? "Your Inbox is empty" : "Nothing matches these filters"}
              description={
                items.length === 0 && filters.status === "inbox" && filters.type === "all"
                  ? "Write something above and sort it out later."
                  : undefined
              }
            />
          ) : (
            <ul className="app-surface divide-y divide-border px-4">
              {visible.map((item) => (
                <InboxItemCard key={item.id} item={item} />
              ))}
            </ul>
          )}
        </InboxPilotGate>
      </motion.div>
    </motion.div>
  )
}
