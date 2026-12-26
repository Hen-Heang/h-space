"use client"

import Link from "next/link"

import { WeekStat } from "@/components/insights/WeekStat"
import { Button } from "@/components/ui/button"
import { PageSection } from "@/components/ui/page-section"
import { Skeleton } from "@/components/ui/skeleton"
import { useWeekInsights } from "@/hooks/useInsights"
import { formatMinutes } from "@/lib/insights"

import { DashboardNote } from "./dashboard-card"
import { HOME_LINK } from "./home-primitives"

/**
 * Home's last section: four numbers for the seven days ending today, from the
 * same query as the Insights page. Loading shows skeletons and a failure says
 * so — neither is presented as a week of zeros. Learning time that was not
 * recorded reads "not tracked", which is different from no practice.
 */
export function WeekSummary() {
  const week = useWeekInsights(0)
  const { activity, tasks, timeEvidence } = week

  return (
    <PageSection
      title="This week"
      description={week.known ? "The last seven days" : undefined}
      action={
        <Link href="/insights" className={HOME_LINK}>
          Insights
        </Link>
      }
    >
      {week.loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 rounded-md" />
          ))}
        </div>
      ) : week.error ? (
        <div>
          <DashboardNote tone="error">Couldn&apos;t load this week&apos;s numbers.</DashboardNote>
          <Button variant="outline" size="sm" onClick={() => void week.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          <WeekStat label="Tasks completed" value={String(tasks.total)} />
          <WeekStat
            label="Learning time"
            value={timeEvidence === "untimed" ? null : formatMinutes(activity.learningMinutes)}
            hint={timeEvidence === "untimed" ? "Practised, time not tracked" : undefined}
          />
          <WeekStat label="Korean practice" value={`${activity.practiceDays} of 7 days`} />
          <WeekStat
            label="Goals moved"
            value={String(tasks.byGoal.size)}
            hint={tasks.byGoal.size > 0 ? "with a task finished" : undefined}
          />
        </dl>
      )}
    </PageSection>
  )
}
