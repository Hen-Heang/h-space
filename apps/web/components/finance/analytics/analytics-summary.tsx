"use client"

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"
import { AmountText } from "@/components/finance/ui/finance-primitives"
import { krw } from "@/lib/finance-format"
import {
  LAST_MONTH_LABEL,
  monthDelta,
  pointsDelta,
  SAME_DAYS_LABEL,
  type MonthDelta,
} from "@/lib/finance/analytics-display"
import { savingsRateReadout, signedKrw } from "@/lib/finance/overview-display"
import { cn } from "@/lib/utils"
import type { MonthTotals } from "@/types/finance"

const DELTA_ICON = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus } as const
const DELTA_CLASS = {
  positive: "text-success",
  negative: "text-destructive",
  neutral: "text-muted-foreground",
} as const

/**
 * Income, expenses, net cash flow and savings rate — once — each with its
 * change since last month. One surface with dividers; this replaces the four
 * tiles, the chart's totals caption and the separate Month comparison list.
 */
export function AnalyticsSummary({
  totals,
  previousTotals,
  previousToDate = null,
  elapsedDays = null,
}: {
  totals: MonthTotals
  previousTotals: MonthTotals
  /** Previous month over the same days; set only while the month is in progress. */
  previousToDate?: MonthTotals | null
  elapsedDays?: number | null
}) {
  const net = totals.netCashFlowKrw
  // A month in progress is compared with the same days of last month, never
  // with all of it.
  const base = previousToDate ?? previousTotals
  const against = previousToDate ? SAME_DAYS_LABEL : LAST_MONTH_LABEL
  const rate = savingsRateReadout(totals.totalIncomeKrw, totals.savingsRatePct, elapsedDays)
  return (
    <dl
      id="analytics-comparison"
      // One column below 360px: two columns there split amounts mid-number.
      className="app-surface grid min-w-0 grid-cols-1 gap-px overflow-hidden bg-border min-[360px]:grid-cols-2 lg:grid-cols-4"
    >
      <Figure
        label="Income"
        value={krw.format(totals.totalIncomeKrw)}
        delta={monthDelta(totals.totalIncomeKrw, base.totalIncomeKrw, { against })}
        was={krw.format(base.totalIncomeKrw)}
        against={against}
      />
      <Figure
        label="Expenses"
        value={krw.format(totals.totalExpenseKrw)}
        delta={monthDelta(totals.totalExpenseKrw, base.totalExpenseKrw, {
          lowerIsBetter: true,
          against,
        })}
        was={krw.format(base.totalExpenseKrw)}
        against={against}
      />
      <Figure
        label="Net cash flow"
        value={signedKrw(net)}
        valueClass={net > 0 ? "text-success" : net < 0 ? "text-destructive" : undefined}
        delta={monthDelta(net, base.netCashFlowKrw, { against })}
        was={signedKrw(base.netCashFlowKrw)}
        against={against}
      />
      <Figure
        label="Savings rate"
        value={rate.kind === "rate" ? rate.text : "Too early to tell"}
        delta={
          rate.kind === "rate"
            ? pointsDelta(totals.savingsRatePct, base.savingsRatePct, against)
            : null
        }
        note={
          rate.kind === "rate"
            ? undefined
            : totals.totalIncomeKrw > 0
              ? "Needs a week of the month"
              : "Add income to calculate"
        }
        was={`${base.savingsRatePct}%`}
        against={against}
      />
    </dl>
  )
}

function Figure({
  label,
  value,
  valueClass,
  delta,
  note,
  was,
  against,
}: {
  label: string
  value: string
  valueClass?: string
  delta: MonthDelta | null
  note?: string
  was: string
  against: string
}) {
  const Icon = delta ? DELTA_ICON[delta.direction] : null
  return (
    <div className="min-w-0 bg-card px-3 py-4 xs:px-4 sm:px-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-1 [overflow-wrap:anywhere] text-lg font-semibold leading-tight tracking-tight tabular-nums sm:text-xl",
          valueClass,
        )}
        title={value}
      >
        <AmountText value={value} />
      </dd>
      {delta && Icon ? (
        <dd
          className={cn(
            "mt-1.5 flex items-start gap-1 text-sm font-medium",
            DELTA_CLASS[delta.tone],
          )}
        >
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{delta.text}</span>
        </dd>
      ) : note ? (
        <dd className="mt-1.5 text-sm text-muted-foreground">{note}</dd>
      ) : null}
      <dd className="mt-0.5 [overflow-wrap:anywhere] text-sm text-muted-foreground tabular-nums">
        {was} {against}
      </dd>
    </div>
  )
}
