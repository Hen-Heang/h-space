"use client"

import { DailyCheckInForm } from "@/components/recovery/DailyCheckInForm"
import { ErrorBanner } from "@/components/ui/error-banner"
import { useHabits } from "@/hooks/useHabits"
import { useRecoveryDailyCheckIns, useRecoveryEvents } from "@/hooks/useRecovery"

function localDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso))
}

/**
 * Recovery › Today's daily check-in (the old /growth/recovery/check-in page).
 * Uses the same query keys as the Today dashboard, so nothing loads twice.
 */
export function RecoveryCheckInSection({ targetId }: { targetId: string }) {
  const { activeHabits } = useHabits()
  const { saveCheckIn, error: checkInError } = useRecoveryDailyCheckIns(targetId)
  const { events, logEvent, error: eventsError } = useRecoveryEvents(targetId)
  const error = checkInError || eventsError

  return (
    <section id="check-in" aria-label="Daily check-in" className="scroll-mt-20 space-y-3">
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <DailyCheckInForm
        healthyHabits={activeHabits.map((habit) => habit.label)}
        onSave={async (input) => {
          await saveCheckIn(input)
          if (input.targetOccurred) {
            const alreadyLogged = events.some(
              (event) => event.kind === "slip" && localDate(event.occurredAt) === input.date,
            )
            if (!alreadyLogged)
              await logEvent({
                kind: "slip",
                intensity: input.strongestUrge ?? input.currentUrge,
                note: input.lesson,
              })
          }
        }}
      />
    </section>
  )
}
