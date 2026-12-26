"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { PageSection } from "@/components/ui/page-section"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useJournal, useJournalMutations } from "@/hooks/useJournal"
import { getApiErrorMessage } from "@/lib/api"
import {
  WEEKLY_REFLECTION_QUESTIONS,
  findWeeklyReflection,
  formatWeekRange,
  isReflectionEmpty,
  reflectionToJournalInput,
  reflectionValuesFromEntry,
  reflectionWeek,
  type WeekWindow,
  type WeeklyReflectionValues,
} from "@/lib/insights"
import type { JournalEntry } from "@/lib/journal"

const FIELDS: {
  key: keyof WeeklyReflectionValues
  placeholder: string
}[] = [
  { key: "achieved", placeholder: "What moved forward, however small" },
  { key: "difficult", placeholder: "What got in the way" },
  { key: "priorities", placeholder: "One per line" },
]

/**
 * The week's reflection: three questions, saved as one journal entry (see
 * lib/insights.ts — no new table). It belongs to a fixed Sunday–Saturday week
 * (`reflectionWeek`), not to the rolling seven days the numbers cover, and is
 * found again by its tag and date: reopening that week shows what was written
 * and saving updates that entry, while a new week starts empty. Nothing is
 * sent to an AI model.
 */
export function WeeklyReflection({ window }: { window: WeekWindow }) {
  const week = reflectionWeek(window)
  const { entries, loading, error } = useJournal({
    from: week.fromIso,
    // journalApi's `to` is inclusive; the week's end is not.
    to: new Date(new Date(week.toIso).getTime() - 1).toISOString(),
  })
  const existing = loading || error ? null : findWeeklyReflection(entries, window)

  return (
    <PageSection
      title="Weekly reflection"
      description={`Three short answers for ${formatWeekRange(week)}. Saved to your journal.`}
      action={
        <Link
          href="/growth/journal"
          className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Open journal
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load this week&apos;s reflection. Nothing was changed — reload to try again.
        </p>
      ) : (
        // Remount when the week or the saved entry changes, so the fields
        // always start from what is stored.
        <ReflectionForm
          key={`${week.startYmd}:${existing?.id ?? "new"}:${existing?.updatedAt ?? ""}`}
          window={window}
          existing={existing}
        />
      )}
    </PageSection>
  )
}

function ReflectionForm({
  window,
  existing,
}: {
  window: WeekWindow
  existing: JournalEntry | null
}) {
  const formId = useId()
  const { create, update } = useJournalMutations()
  const saved = reflectionValuesFromEntry(existing)
  const [values, setValues] = useState<WeeklyReflectionValues>(saved)

  const saving = create.isPending || update.isPending
  const dirty = FIELDS.some(({ key }) => values[key] !== saved[key])
  const empty = isReflectionEmpty(values)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (saving || empty || !dirty) return
    const input = reflectionToJournalInput(values, window)
    try {
      if (existing) {
        // Keep the entry's own date and any tags the user added in Reflect.
        await update.mutateAsync({
          id: existing.id,
          input: {
            title: existing.title ?? input.title,
            achievement: input.achievement,
            blocker: input.blocker,
            content: input.content,
          },
        })
      } else {
        await create.mutateAsync(input)
      }
      toast.success("Reflection saved")
    } catch (e) {
      toast.error("Couldn't save your reflection", {
        description: getApiErrorMessage(e, "Your answers are still here. Please try again."),
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {FIELDS.map(({ key, placeholder }) => (
        <div key={key}>
          <label htmlFor={`${formId}-${key}`} className="text-sm font-medium text-foreground">
            {WEEKLY_REFLECTION_QUESTIONS[key]}
          </label>
          <Textarea
            id={`${formId}-${key}`}
            value={values[key]}
            onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
            placeholder={placeholder}
            maxLength={2000}
            className="mt-1.5 min-h-20"
          />
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving || empty || !dirty}>
          {saving ? "Saving…" : existing ? "Save changes" : "Save reflection"}
        </Button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {existing && !dirty ? "Saved" : dirty && !empty ? "Unsaved changes" : ""}
        </p>
      </div>
    </form>
  )
}
