"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Star } from "lucide-react"

import { HealthBadge } from "@/components/goals/HealthBadge"
import { RowList } from "@/components/ui/row-list"
import { Skeleton } from "@/components/ui/skeleton"
import { goalsQueryKey } from "@/hooks/useGoals"
import { goalsApi } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"
import { computeListGoalHealth } from "@/lib/goal-health"
import { goalTaskProgress, selectActiveGoals } from "@/lib/home-dashboard"

import { DashboardNote } from "./dashboard-card"
import { CompactSummary, HOME_ROW } from "./home-primitives"

/**
 * Compact "Goals" section for Home. Reads the same `goalsQueryKey` cache as
 * /goals, so it never adds a fetch when Goals was already visited.
 *
 * Two different measures, shown differently on purpose: the goal's **health**
 * (on track, needs attention, …) is its status, beside the title (the reason
 * is the badge's tooltip and on the goal page); **task completion** is a separate, neutral
 * "n of m tasks done" line. Finishing every task is not the same as reaching
 * the outcome, so the task bar never uses the accent colour of progress.
 */
export function ActiveGoalsCard() {
  const userId = getUserId()
  const {
    data = [],
    isPending: loading,
    isError: error,
  } = useQuery({
    queryKey: goalsQueryKey(userId),
    queryFn: () => goalsApi.list(),
    enabled: userId != null,
  })
  const goals = selectActiveGoals(data)

  return (
    <CompactSummary title="Goals" action={{ href: "/goals", label: "All goals" }}>
      {loading ? (
        <div className="space-y-2 py-1">
          <Skeleton className="h-12 w-full rounded-md" />
          <Skeleton className="h-12 w-full rounded-md" />
        </div>
      ) : error ? (
        <DashboardNote tone="error">Couldn&apos;t load your goals.</DashboardNote>
      ) : goals.length === 0 ? (
        <DashboardNote>
          No active goals.{" "}
          <Link href="/goals" className="font-medium text-primary hover:underline">
            Set one
          </Link>
        </DashboardNote>
      ) : (
        <RowList>
          {goals.map((goal) => {
            const progress = goalTaskProgress(goal)
            // Live, same as the Goals list — the stored health_status only
            // refreshes when the goal's detail page is opened.
            const health = computeListGoalHealth(goal, new Date())
            return (
              <li key={goal.id}>
                <Link
                  href={`/goals/${goal.id}`}
                  className={`${HOME_ROW} flex-col items-stretch gap-1 rounded-md py-2.5 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring`}
                >
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="flex min-w-0 flex-1 basis-40 items-start gap-2">
                      {goal.isStarred && (
                        <Star
                          size={14}
                          className="mt-1 shrink-0 fill-amber-400 text-amber-400"
                          aria-label="Starred"
                        />
                      )}
                      <span className="line-clamp-2 min-w-0 flex-1 break-words text-base font-medium text-foreground">
                        {goal.title}
                      </span>
                    </span>
                    <HealthBadge status={health.status} reason={health.reason} />
                  </span>
                  {progress && (
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                        {progress.completed} of {progress.total}{" "}
                        {progress.total === 1 ? "task" : "tasks"} done
                      </span>
                      {/* Neutral on purpose: task completion, not goal outcome. */}
                      <span
                        className="block h-1 max-w-40 flex-1 overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-label={`${goal.title}: tasks done`}
                        aria-valuenow={progress.pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <span
                          className="block h-full rounded-full bg-muted-foreground/50"
                          style={{ width: `${progress.pct}%` }}
                        />
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </RowList>
      )}
    </CompactSummary>
  )
}
