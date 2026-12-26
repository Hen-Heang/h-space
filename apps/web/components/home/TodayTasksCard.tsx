"use client"

import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { CheckCircle2, Circle } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { RowList } from "@/components/ui/row-list"
import { useQuery } from "@tanstack/react-query"

import { goalsQueryKey } from "@/hooks/useGoals"
import { useTodaysTasks } from "@/hooks/useTodaysTasks"
import { goalsApi } from "@/lib/api"
import { getUserId } from "@/lib/auth-store"
import {
  TODAY_ACTION_LIMIT,
  goalTaskHref,
  selectFocusGoal,
  selectSuggestedActions,
} from "@/lib/home-dashboard"
import { todayInAppTimezone } from "@/lib/task-status"

import { DashboardNote } from "./dashboard-card"
import { HOME_LINK, HOME_ROW } from "./home-primitives"

// Home shows at most three things to do today (Hengo V2); the full list is
// one link away in Tasks.
const VISIBLE_LIMIT = TODAY_ACTION_LIMIT

/** Where a task row leads: its goal's tasks with the task opened, or the calendar. */
function taskHref(task: { id: string; goal_id?: string | null }) {
  return task.goal_id ? goalTaskHref(task.goal_id, task.id) : "/goals/calendar"
}

/**
 * Home's "Today": at most three tasks to do now — shares useTodaysTasks'
 * query cache with the full Tasks tab (/goals/tasks) and Goals Overview's
 * GoalTasksSnapshot, so mounting this here never triggers an extra fetch.
 * Overdue tasks surface first; blocked tasks are left out (they can't be done
 * now) and anything past the cap is reachable via "View all".
 *
 * When fewer than three tasks are due, the free rows are offered as
 * **suggestions**: the next open task of an active goal — tasks that already
 * exist with a later date or none. They sit under their own label, link to
 * the task, and are never created, dated or checked off from here.
 *
 * Each row is two sibling controls — the completion toggle and a link to the
 * task — never a button nested inside a clickable row.
 */
export function TodayTasksCard() {
  const { groups, totalCount, hiddenByFilterCount, loading, error, handleToggleTaskCompletion } =
    useTodaysTasks()

  const open = [...groups.overdue, ...groups.scheduled, ...groups.anytime]
  const pending = open.filter((task) => task.status !== "blocked")
  const blockedCount = open.length - pending.length
  const visible = pending.slice(0, VISIBLE_LIMIT)
  const remaining = Math.max(0, pending.length - VISIBLE_LIMIT)
  // Blocked tasks are left off Home, but they are not done.
  const allDone = totalCount > 0 && open.length === 0
  const onlyBlocked = pending.length === 0 && blockedCount > 0

  // Same cache as the focus card and the Goals page; no extra request.
  const userId = getUserId()
  const { data: goals } = useQuery({
    queryKey: goalsQueryKey(userId),
    queryFn: () => goalsApi.list(),
    enabled: userId != null,
  })
  const todayYmd = todayInAppTimezone()
  const suggestions =
    loading || error || !goals
      ? []
      : selectSuggestedActions(goals, todayYmd, {
          limit: VISIBLE_LIMIT - visible.length,
          excludeTaskIds: new Set(open.map((task) => task.id)),
          focusGoalId: selectFocusGoal(goals, todayYmd)?.goal.id,
        })

  return (
    <div>
      {loading ? (
        <div className="space-y-2 py-1">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : error ? (
        <DashboardNote tone="error">Couldn&apos;t load today&apos;s tasks.</DashboardNote>
      ) : totalCount === 0 && hiddenByFilterCount > 0 ? (
        <DashboardNote>
          {hiddenByFilterCount} {hiddenByFilterCount === 1 ? "task is" : "tasks are"} hidden by your
          goal filter.{" "}
          <Link href="/goals/tasks" className="font-medium text-primary hover:underline">
            Change it in Tasks
          </Link>
        </DashboardNote>
      ) : totalCount === 0 ? (
        <DashboardNote>
          No tasks for today.{" "}
          <Link href="/goals/tasks" className="font-medium text-primary hover:underline">
            Add a task for today
          </Link>
        </DashboardNote>
      ) : allDone ? (
        <motion.p
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          className="flex items-center gap-2 py-2 text-sm font-medium text-success"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          All tasks done for today.
        </motion.p>
      ) : onlyBlocked ? (
        <DashboardNote>
          {blockedCount} {blockedCount === 1 ? "task for today is" : "tasks for today are"} blocked.{" "}
          <Link href="/goals/tasks" className="font-medium text-primary hover:underline">
            Open Tasks
          </Link>
        </DashboardNote>
      ) : (
        <>
          <RowList aria-label="Today’s pending tasks">
            <AnimatePresence initial={false}>
              {visible.map((task) => {
                const overdue = groups.isOverdue(task)
                const title = task.title || task.description
                return (
                  <motion.li
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className={HOME_ROW}
                  >
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      aria-label={
                        task.completed ? `Mark "${title}" incomplete` : `Mark "${title}" complete`
                      }
                      onClick={() => void handleToggleTaskCompletion(task.id, task.completed)}
                      className="-my-1 flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
                      ) : (
                        <Circle className="size-5" aria-hidden="true" />
                      )}
                    </motion.button>
                    <Link
                      href={taskHref(task)}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md px-1 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="line-clamp-2 min-w-0 flex-1 break-words text-base text-foreground">
                        {title}
                      </span>
                      {overdue && (
                        <span className="shrink-0 rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                          Overdue
                        </span>
                      )}
                    </Link>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </RowList>
          {remaining > 0 && (
            <Link href="/goals/tasks" className={`${HOME_LINK} mt-1`}>
              +{remaining} more task{remaining === 1 ? "" : "s"} today
            </Link>
          )}
        </>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-muted-foreground">
            Suggested next · not scheduled for today
          </p>
          <RowList aria-label="Suggested next tasks" className="mt-1">
            {suggestions.map(({ task, goalId, goalTitle }) => (
              <li key={task.id}>
                <Link
                  href={goalTaskHref(goalId, task.id)}
                  className={`${HOME_ROW} rounded-md px-1 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words text-base text-foreground">
                      {task.title || task.description}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                      {goalTitle}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </RowList>
        </div>
      )}
    </div>
  )
}
