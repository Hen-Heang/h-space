import Link from "next/link"
import { CheckCircle2, ChevronDown, ChevronRight, CircleAlert, Eye, HelpCircle } from "lucide-react"

import { FinanceProgress, FinanceSection } from "@/components/finance/ui/finance-primitives"
import { krw } from "@/lib/finance-format"
import { cn } from "@/lib/utils"
import type { FinanceBucketHealth, FinancialHealthSummary } from "@/types/finance"

const BUCKET_LABEL: Record<FinanceBucketHealth["bucket"], string> = {
  essential: "Essentials",
  lifestyle: "Lifestyle",
  future: "Future",
}

const BUCKET_STATUS: Record<
  FinanceBucketHealth["status"],
  { label: string; tone: "positive" | "warning" | "expense" | "neutral"; className: string }
> = {
  healthy: { label: "Healthy", tone: "positive", className: "text-success" },
  watch: { label: "Watch", tone: "warning", className: "text-warning" },
  over: { label: "Over", tone: "expense", className: "text-destructive" },
  below: { label: "Below target", tone: "expense", className: "text-destructive" },
  unavailable: { label: "Unavailable", tone: "neutral", className: "text-muted-foreground" },
}

const OVERALL_STATUS: Record<
  FinancialHealthSummary["overallStatus"],
  { label: string; icon: typeof CheckCircle2; className: string }
> = {
  good: { label: "Good", icon: CheckCircle2, className: "text-success" },
  watch: { label: "Watch", icon: Eye, className: "text-warning" },
  attention: { label: "Attention", icon: CircleAlert, className: "text-destructive" },
  unavailable: { label: "Unavailable", icon: HelpCircle, className: "text-muted-foreground" },
}

// The bar is the bucket's share of its own target, not of income: a full bar
// means "at or past the line"; the status label says which side that is.
function bucketProgressValue(health: FinanceBucketHealth): number {
  if (health.percentageOfIncome === null || health.targetPercentage <= 0) return 0
  return (health.percentageOfIncome / health.targetPercentage) * 100
}

const DETAIL_ROW =
  "flex min-h-16 w-full min-w-0 items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"

/**
 * The end of the Overview: the details behind the month, one row each, so
 * they stay reachable without competing with the summary above.
 *  - Financial health (the money rule: Essentials · Lifestyle · Future) opens
 *    in place — a native <details>, so it works with keyboard and screen
 *    readers without extra script.
 *  - Analytics holds the daily trend, every category and payment methods.
 *  - Review is the month's full write-up.
 */
export function MonthDetails({
  health,
  monthLabel,
  hasTransactions,
}: {
  health: FinancialHealthSummary
  monthLabel: string
  hasTransactions: boolean
}) {
  const overall = OVERALL_STATUS[health.overallStatus]
  const OverallIcon = overall.icon
  const recommendations =
    health.overallStatus === "unavailable" ? [] : health.recommendations.slice(0, 2)

  return (
    <FinanceSection id="finance-details" title="Details">
      <div className="app-surface min-w-0 divide-y divide-border overflow-hidden">
        <details className="group" data-testid="finance-health">
          <summary
            className={cn(
              DETAIL_ROW,
              "cursor-pointer list-none [&::-webkit-details-marker]:hidden",
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-base font-medium">Financial health</span>
              {/* Shown once opened on phones, where it would squeeze the row. */}
              <span className="mt-0.5 hidden text-sm text-muted-foreground sm:block">
                Essentials, lifestyle and future against your money rule.
              </span>
            </span>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 text-sm font-medium",
                overall.className,
              )}
            >
              <OverallIcon className="size-4" aria-hidden="true" />
              {overall.label}
            </span>
            <ChevronDown
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-border">
            <p className="px-4 pt-3 text-sm text-muted-foreground sm:hidden">
              Essentials, lifestyle and future against your money rule.
            </p>
            <div className="grid divide-y divide-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              <Bucket health={health.essential} />
              <Bucket health={health.lifestyle} />
              <Bucket health={health.future} />
            </div>
            {recommendations.length > 0 && (
              <div className="space-y-1 border-t border-border px-4 py-3 sm:px-6">
                {recommendations.map((note, index) => (
                  <p
                    key={note}
                    className={cn(
                      "text-sm leading-relaxed",
                      index === 0 ? "font-medium text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {note}
                  </p>
                ))}
              </div>
            )}
          </div>
        </details>

        {hasTransactions && (
          <>
            <DetailLink
              href="/finance/analytics"
              title="Analytics"
              description="Daily trend, every category and payment methods."
            />
            <DetailLink
              href="/finance/review"
              title={`Review ${monthLabel}`}
              description="Totals, category changes, budgets, subscriptions and savings goals."
            />
          </>
        )}
      </div>
    </FinanceSection>
  )
}

function DetailLink({
  href,
  title,
  description,
}: {
  href: string
  title: string
  description: string
}) {
  return (
    <Link href={href} className={DETAIL_ROW}>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{description}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}

function Bucket({ health }: { health: FinanceBucketHealth }) {
  const label = BUCKET_LABEL[health.bucket]
  const status = BUCKET_STATUS[health.status]
  const pct = health.percentageOfIncome === null ? "—" : `${Math.round(health.percentageOfIncome)}%`
  const target = `${health.direction === "maximum" ? "max" : "min"} ${health.targetPercentage}%`

  return (
    <div className="min-w-0 px-4 py-4 sm:px-5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-base font-medium">{label}</p>
        {health.status !== "unavailable" && (
          <p className={cn("text-sm font-medium", status.className)}>{status.label}</p>
        )}
      </div>
      <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
        {pct}
        <span className="ml-1.5 text-sm font-normal text-muted-foreground">
          of income · {target}
        </span>
      </p>
      <div className="mt-2">
        <FinanceProgress
          value={bucketProgressValue(health)}
          label={`${label} is ${pct} of income against a ${target} guideline`}
          tone={status.tone}
        />
      </div>
      <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
        {krw.format(health.amountKrw)}
      </p>
    </div>
  )
}
