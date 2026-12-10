"use client"

import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { RowList } from "@/components/ui/row-list"
import { AmountText } from "@/components/finance/ui/finance-primitives"
import { krw } from "@/lib/finance-format"
import { formatLastCharge } from "@/lib/finance/subscriptions-display"
import type { DetectedSubscription, SubscriptionStatus } from "@/types/finance"

/**
 * Merchants that repeat without a steady schedule or amount. They are never
 * counted in the totals. "Mark as subscription" keeps one on the main list;
 * "Ignore" hides it.
 */
export function PossibleRecurring({
  items,
  savingKey,
  onStatusChange,
}: {
  items: DetectedSubscription[]
  savingKey: string | null
  onStatusChange: (subscription: DetectedSubscription, status: SubscriptionStatus) => void
}) {
  const [open, setOpen] = useState(false)
  if (items.length === 0) return null

  return (
    <section aria-labelledby="possible-recurring-heading" className="space-y-2">
      <button
        type="button"
        id="possible-recurring-heading"
        aria-expanded={open}
        aria-controls="possible-recurring-list"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ChevronDown
          className={`size-4 shrink-0 transition-transform ${open ? "" : "-rotate-90"}`}
          aria-hidden="true"
        />
        Possible recurring ({items.length})
      </button>
      {open && (
        <div id="possible-recurring-list" className="space-y-2">
          <p className="text-xs text-muted-foreground">
            These payments repeat but not on a steady schedule or amount, so they are not counted.
          </p>
          <RowList surface>
            {items.map((item) => (
              <li
                key={item.key}
                className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-3 sm:px-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-base font-medium leading-snug">{item.name}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                    {item.occurrenceCount} payments · Last{" "}
                    {formatLastCharge(item.lastPaymentDate)} · Avg{" "}
                    <AmountText value={krw.format(item.averageAmountKrw)} />
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingKey === item.key}
                    onClick={() => onStatusChange(item, "keep")}
                  >
                    Mark as subscription
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={savingKey === item.key}
                    onClick={() => onStatusChange(item, "cancelled")}
                  >
                    Ignore
                  </Button>
                </div>
              </li>
            ))}
          </RowList>
        </div>
      )}
    </section>
  )
}
