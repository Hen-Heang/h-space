"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

import { CheckInsList } from "@/components/recovery/CheckInsList"
import { DebriefForm } from "@/components/recovery/DebriefForm"
import { LogFlow } from "@/components/recovery/LogFlow"
import { RecoveryInsights } from "@/components/recovery/RecoveryInsights"
import { RecoveryPageSkeleton } from "@/components/recovery/RecoveryPageSkeleton"
import { RecoveryShell } from "@/components/recovery/RecoveryShell"
import { WeeklyReviewCard } from "@/components/recovery/WeeklyReviewCard"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  useRecoveryDailyCheckIns,
  useRecoveryEvents,
  useRecoveryHabitFromParams,
  useRecoveryHabits,
  useRecoveryPlans,
  useRecoveryPrivacy,
  useRecoveryTriggers,
  useRecoveryWeeklyReviews,
} from "@/hooks/useRecovery"
import { useSessionTimer } from "@/hooks/useSessionTimer"
import {
  HIDDEN_INSIGHT_SECTIONS,
  RECOVERY_INSIGHT_LABELS,
  RECOVERY_INSIGHT_SECTIONS,
  parseRecoveryInsightSection,
  recoveryInsightsHref,
  type RecoveryInsightSection,
} from "@/lib/growth/views"
import type { RecoveryHabit } from "@/lib/types"

// Recovery › Insights (2026-12-10): patterns, logging a moment, check-in
// history, the weekly review and the debrief after a hard moment — the old
// /insights, /log, /checkins, /review and /debrief pages. The section lives
// in the URL (`?section=`); `?habitId=` picks a target as /log and /checkins
// did.
export default function RecoveryInsightsPage() {
  return (
    <RecoveryShell>
      <Suspense fallback={<RecoveryPageSkeleton width="3xl" cards={2} />}>
        <RecoveryInsightsContent />
      </Suspense>
    </RecoveryShell>
  )
}

const DEBRIEF_KEY = "hengo-recovery-debrief"

function RecoveryInsightsContent() {
  useSessionTimer("recovery")
  const router = useRouter()
  const searchParams = useSearchParams()
  const section = parseRecoveryInsightSection(searchParams)
  const { habit: target, loading, error } = useRecoveryHabitFromParams()

  const sections = RECOVERY_INSIGHT_SECTIONS.filter(
    (s) => !HIDDEN_INSIGHT_SECTIONS.has(s) || s === section,
  )

  const go = (next: RecoveryInsightSection) => {
    const href = recoveryInsightsHref(next)
    const habitId = searchParams.get("habitId")
    const withHabit = habitId
      ? `${href}${href.includes("?") ? "&" : "?"}habitId=${encodeURIComponent(habitId)}`
      : href
    router.push(withHabit, { scroll: false })
  }

  if (loading) return <RecoveryPageSkeleton width="3xl" cards={2} />
  if (error || !target)
    return <ErrorBanner>{error || "Create a private recovery plan first."}</ErrorBanner>

  return (
    <div className="space-y-6">
      <Tabs value={section} onValueChange={(next) => go(next as RecoveryInsightSection)}>
        <TabsList
          aria-label="Insights sections"
          className="no-scrollbar w-fit max-w-full overflow-x-auto"
        >
          {sections.map((s) => (
            <TabsTrigger key={s} value={s}>
              {RECOVERY_INSIGHT_LABELS[s]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {section === "patterns" && <PatternsSection target={target} />}
      {section === "log" && (
        <LogSection
          target={target}
          onLogged={(kind, eventId) => {
            // Slips get a calm debrief instead of a "nice job" screen;
            // anything else is offered a Pause.
            if (kind === "slip") {
              sessionStorage.setItem(DEBRIEF_KEY, JSON.stringify({ eventId, habitId: target.id }))
              go("debrief")
            } else {
              router.push("/growth/recovery/urge")
            }
          }}
        />
      )}
      {section === "history" && <HistorySection target={target} />}
      {section === "review" && <ReviewSection target={target} />}
      {section === "debrief" && <DebriefSection onDone={() => router.push("/growth/recovery")} />}
    </div>
  )
}

function SectionIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{children}</p>
    </div>
  )
}

function PatternsSection({ target }: { target: RecoveryHabit }) {
  const { events, loading: eventsLoading, error: eventsError } = useRecoveryEvents(target.id)
  const { triggers, loading: triggersLoading, error: triggersError } = useRecoveryTriggers()
  if (eventsLoading || triggersLoading) return <RecoveryPageSkeleton width="3xl" cards={1} />
  const error = eventsError || triggersError
  return (
    <div className="space-y-5">
      <SectionIntro title="Understand patterns without judgment">
        All calculations are deterministic and based only on records you chose to save.
      </SectionIntro>
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <RecoveryInsights target={target} events={events} triggers={triggers} />
    </div>
  )
}

function LogSection({
  target,
  onLogged,
}: {
  target: RecoveryHabit
  onLogged: (kind: string, eventId: string) => void
}) {
  const { logEvent, error: eventsError } = useRecoveryEvents(target.id)
  const { triggers, loading, error: triggersError } = useRecoveryTriggers()
  if (loading) return <RecoveryPageSkeleton width="3xl" cards={1} />
  const error = eventsError || triggersError
  return (
    <div className="space-y-3">
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <LogFlow
        triggers={triggers}
        onSubmit={async (input) => {
          const event = await logEvent(input)
          onLogged(input.kind, event.id)
        }}
      />
    </div>
  )
}

function HistorySection({ target }: { target: RecoveryHabit }) {
  const { events, loading, error, updateEvent, deleteEvent } = useRecoveryEvents(target.id)
  if (loading) return <RecoveryPageSkeleton width="3xl" cards={2} />
  return (
    <div className="space-y-3">
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <p className="text-xs font-medium text-muted-foreground">
        {events.length} check-in{events.length === 1 ? "" : "s"}
      </p>
      <CheckInsList
        events={events}
        onUpdateNote={(id, note) => updateEvent(id, { note })}
        onDelete={deleteEvent}
      />
    </div>
  )
}

function ReviewSection({ target }: { target: RecoveryHabit }) {
  const { events, loading: eventsLoading, error: eventsError } = useRecoveryEvents(target.id)
  const {
    checkIns,
    loading: checkInsLoading,
    error: checkInsError,
  } = useRecoveryDailyCheckIns(target.id)
  const { triggers, loading: triggersLoading, error: triggersError } = useRecoveryTriggers()
  const { settings } = useRecoveryPrivacy()
  const {
    reviews,
    loading: reviewsLoading,
    error: reviewsError,
    saveReview,
  } = useRecoveryWeeklyReviews(target.id)
  if (eventsLoading || checkInsLoading || triggersLoading || reviewsLoading)
    return <RecoveryPageSkeleton width="3xl" cards={1} />
  const error = eventsError || checkInsError || triggersError || reviewsError
  return (
    <div className="space-y-5">
      <SectionIntro title="Learn from the week, then adjust one thing">
        This review uses deterministic statistics first. Honest records add context; they never
        erase progress.
      </SectionIntro>
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <WeeklyReviewCard
        events={events}
        checkIns={checkIns}
        triggers={triggers}
        previousReview={reviews[0]}
        aiConsent={settings?.aiConsent ?? false}
        onSave={saveReview}
      />
    </div>
  )
}

type DebriefContext = { eventId?: string; habitId?: string }

function readDebriefContext(): DebriefContext {
  if (typeof window === "undefined") return {}
  try {
    return JSON.parse(sessionStorage.getItem(DEBRIEF_KEY) ?? "{}") as DebriefContext
  } catch {
    return {}
  }
}

function DebriefSection({ onDone }: { onDone: () => void }) {
  const [context] = useState(readDebriefContext)
  const { habits, activeHabit } = useRecoveryHabits()
  const habit = habits.find((item) => item.id === context.habitId) ?? activeHabit
  const { annotateEvent, error: eventsError } = useRecoveryEvents(habit?.id ?? null)
  const { addPlan, error: plansError } = useRecoveryPlans(habit?.id ?? null)
  const error = eventsError || plansError

  return (
    <div className="space-y-3">
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <DebriefForm
        onSave={async ({ reflection, ifText, thenText }) => {
          if (context.eventId && reflection) await annotateEvent(context.eventId, reflection)
          if (ifText && thenText)
            await addPlan({ ifText, thenText, sourceEventId: context.eventId })
          sessionStorage.removeItem(DEBRIEF_KEY)
          onDone()
        }}
      />
    </div>
  )
}
