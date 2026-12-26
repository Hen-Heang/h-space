"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Share, Star } from "lucide-react"
import { toast } from "sonner"

import { HealthBadge } from "@/components/goals/HealthBadge"
import { Button } from "@/components/ui/button"
import { PageSection } from "@/components/ui/page-section"
import { Skeleton } from "@/components/ui/skeleton"
import { goalsQueryKey } from "@/hooks/useGoals"
import { goalsApi } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"
import { describeDeadline, describeTaskProgress, summarizeGoalStatus } from "@/lib/goal-status"
import { goalTaskHref, selectFocusGoal } from "@/lib/home-dashboard"
import { shareOrCopy } from "@/lib/share"
import { todayInAppTimezone } from "@/lib/task-status"

import { DashboardNote } from "./dashboard-card"
import { HOME_LINK } from "./home-primitives"

/**
 * Home's first section: the one goal to work on now, with its progress, its
 * date and the next task. Which goal is `selectFocusGoal`'s decision (starred
 * first, then the one with work due soonest) — no stored "primary goal".
 *
 * Reads the same `goalsQueryKey` cache as Goals, so it adds no request when
 * Goals was already opened. The status (progress, deadline, health) comes
 * from lib/goal-status.ts — the numbers the Goals page and MCP report.
 */
export function FocusGoalCard() {
  const userId = getUserId()
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: goalsQueryKey(userId),
    queryFn: () => goalsApi.list(),
    enabled: userId != null,
  })
  const todayYmd = todayInAppTimezone()
  const focus = data ? selectFocusGoal(data, todayYmd) : null

  return (
    <PageSection
      title="Current focus"
      action={
        <Link href="/goals" className={HOME_LINK}>
          All goals
        </Link>
      }
    >
      {isPending ? (
        <div className="app-surface space-y-3 p-4 sm:p-5" aria-busy="true">
          <Skeleton className="h-6 w-2/3 rounded-md" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-11 w-40 rounded-md" />
        </div>
      ) : isError ? (
        <div className="app-surface p-4 sm:p-5">
          <DashboardNote tone="error">Couldn&apos;t load your goals.</DashboardNote>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : !focus ? (
        <div className="app-surface p-4 sm:p-5">
          <p className="text-base font-medium text-foreground">No active goal yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick one thing you want to move forward. Home will show its next step here.
          </p>
          <Button asChild className="mt-4">
            <Link href="/goals/create">Create a goal</Link>
          </Button>
        </div>
      ) : (
        <FocusGoal focus={focus} todayYmd={todayYmd} />
      )}
    </PageSection>
  )
}

function FocusGoal({
  focus,
  todayYmd,
}: {
  focus: NonNullable<ReturnType<typeof selectFocusGoal>>
  todayYmd: string
}) {
  const { goal, next } = focus
  const status = summarizeGoalStatus(goal, { todayYmd })
  const { taskProgress } = status
  const continueHref = next ? goalTaskHref(goal.id, next.task.id) : `/goals/${goal.id}`
  const nextTitle = next ? next.task.title || next.task.description || "" : ""

  return (
    <div className="app-surface p-4 sm:p-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <h3 className="flex min-w-0 flex-1 basis-48 items-start gap-2 text-lg font-semibold leading-snug text-foreground">
          {goal.isStarred && (
            <Star
              size={16}
              className="mt-1 shrink-0 fill-amber-400 text-amber-400"
              aria-label="Starred"
            />
          )}
          <span className="min-w-0 break-words">{goal.title}</span>
        </h3>
        <HealthBadge status={status.health.status} reason={status.health.reason} />
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="tabular-nums text-foreground">{describeTaskProgress(taskProgress)}</span>
          {taskProgress.percent != null && (
            <span className="tabular-nums text-muted-foreground">{taskProgress.percent}%</span>
          )}
        </div>
        {taskProgress.percent != null && (
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={`${goal.title}: tasks done`}
            aria-valuenow={taskProgress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${taskProgress.percent}%` }}
            />
          </div>
        )}
        <p className="mt-2 text-sm text-muted-foreground">{describeDeadline(status.deadline)}</p>
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <p className="text-xs font-medium text-muted-foreground">Next</p>
        <p className="mt-1 break-words text-base text-foreground">
          {next
            ? nextTitle
            : taskProgress.state === "no_tasks"
              ? "No tasks yet — add the first step."
              : taskProgress.state === "all_done"
                ? "Every task is done. Add the next step, or mark the goal complete."
                : "The open tasks are blocked. Open the goal to unblock one."}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button asChild className="flex-1 sm:flex-none">
            <Link href={continueHref}>
              {next ? "Continue" : "Open goal"}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          {next && (
            // Hands the task to the share sheet (or the clipboard) so it can be
            // dropped into another app. One-way, started by the user; Hengo
            // does not sync with that app.
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Share or copy this task"
              onClick={() => void shareNextTask(nextTitle, continueHref)}
            >
              <Share aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

async function shareNextTask(title: string, href: string) {
  const outcome = await shareOrCopy({ title, url: href })
  if (outcome === "copied") toast.success("Task copied", { description: "Title and link." })
  else if (outcome === "unavailable") toast.error("Couldn't share or copy this task")
}
