"use client"

import { Suspense } from "react"

import { ErrorBanner } from "@/components/ui/error-banner"
import { PlansList } from "@/components/recovery/PlansList"
import { ProtectionChecklist } from "@/components/recovery/ProtectionChecklist"
import { RecoveryPageSkeleton } from "@/components/recovery/RecoveryPageSkeleton"
import { RecoveryShell } from "@/components/recovery/RecoveryShell"
import { TriggersManager } from "@/components/recovery/TriggersManager"
import { WhenThenPlanBuilder } from "@/components/recovery/WhenThenPlanBuilder"
import {
  useRecoveryHabitFromParams,
  useRecoveryPlans,
  useRecoveryProtection,
  useRecoveryTriggers,
} from "@/hooks/useRecovery"
import { useSessionTimer } from "@/hooks/useSessionTimer"

// Recovery › Plan (2026-12-10): When–Then plans, environment protection and
// triggers on one screen — the old /plan, /plans and /triggers pages.
// `?habitId=` picks a target other than the active one, as /plans did.
export default function RecoveryPlanPage() {
  return (
    <RecoveryShell>
      <Suspense fallback={<RecoveryPageSkeleton width="3xl" cards={3} />}>
        <RecoveryPlanContent />
      </Suspense>
    </RecoveryShell>
  )
}

function RecoveryPlanContent() {
  useSessionTimer("recovery")
  const { habit: target, loading: targetLoading, error: targetError } = useRecoveryHabitFromParams()
  const {
    plans,
    duePlans,
    loading: plansLoading,
    error: plansError,
    addPlan,
    reviewPlan,
    updatePlan,
    deletePlan,
  } = useRecoveryPlans(target?.id ?? null)
  const {
    items,
    loading: protectionLoading,
    error: protectionError,
    saveItem,
  } = useRecoveryProtection(target?.id ?? null)
  const {
    triggers,
    loading: triggersLoading,
    error: triggersError,
    addTrigger,
    updateTrigger,
    deleteTrigger,
  } = useRecoveryTriggers()

  if (targetLoading || plansLoading || protectionLoading || triggersLoading)
    return <RecoveryPageSkeleton width="3xl" cards={3} />
  const error = targetError || plansError || protectionError
  if (error || !target)
    return <ErrorBanner>{error || "Create a private recovery plan first."}</ErrorBanner>

  const firstTrigger = triggers[0]
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Prepare before the difficult moment</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
          Rehearse a small response and make your environment support it.
        </p>
      </div>
      <WhenThenPlanBuilder
        suggestion={
          firstTrigger
            ? {
                ifText: firstTrigger.label,
                thenText:
                  "I will leave the room, take three slow breaths, and begin a five-minute safe task",
              }
            : undefined
        }
        onCreate={addPlan}
      />
      <section aria-labelledby="recovery-plans-title" className="space-y-3">
        <h2 id="recovery-plans-title" className="text-base font-semibold">
          Saved When–Then plans
        </h2>
        <PlansList
          plans={plans}
          duePlans={duePlans}
          onReview={reviewPlan}
          onUpdate={updatePlan}
          onDelete={deletePlan}
        />
      </section>
      <ProtectionChecklist items={items} onSave={saveItem} />
      <section
        id="triggers"
        aria-labelledby="recovery-triggers-title"
        className="scroll-mt-20 space-y-3"
      >
        <div>
          <h2 id="recovery-triggers-title" className="text-base font-semibold">
            Triggers
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tags for what tends to come before a hard moment. They feed your plans and patterns.
          </p>
        </div>
        {triggersError && <ErrorBanner>{triggersError}</ErrorBanner>}
        <TriggersManager
          triggers={triggers}
          onAdd={addTrigger}
          onUpdate={updateTrigger}
          onDelete={deleteTrigger}
        />
      </section>
    </div>
  )
}
