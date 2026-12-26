"use client"

import Link from "next/link"
import { CalendarDays, Inbox, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"

import { GoalsHubNav } from "./GoalsHubNav"

interface GoalsHubHeaderProps {
  description: string
  stats?: Array<{ label: string; value: string }>
  /**
   * The one action beside the tabs. "new-goal" (default) on Goals/Overview;
   * "upcoming-tasks" on Tasks, whose primary action is its own composer — it
   * links to Calendar, where future-dated tasks and tasks without a goal are
   * listed, so they stay one tap away now that Calendar isn't a tab.
   */
  action?: "new-goal" | "upcoming-tasks"
}

/**
 * Shared header for the Planner's Goals/Tasks/Overview routes: the local tabs
 * with one action beside them, then a one-line description. The page title
 * itself lives in the shell header (`Planner / Goals`), so there is no second
 * hero repeating it. Per-tab stats are opt-in (Overview only) and render as a
 * compact inline row.
 */
export function GoalsHubHeader({ description, stats, action = "new-goal" }: GoalsHubHeaderProps) {
  return (
    <div className="space-y-3">
      <GoalsHubNav
        actions={
          action === "upcoming-tasks" ? (
            // The two task views without a tab of their own (Hengo V2): the
            // calendar for later work, and the Inbox of things to sort.
            <>
              <Button asChild size="sm" variant="outline" className="h-9 rounded-md px-3">
                <Link href="/inbox">
                  <Inbox size={16} aria-hidden="true" />
                  Inbox
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="h-9 rounded-md px-3">
                <Link href="/goals/calendar?view=month">
                  <CalendarDays size={16} aria-hidden="true" />
                  Upcoming tasks
                </Link>
              </Button>
            </>
          ) : (
            <Button asChild size="sm" className="h-9 rounded-md px-3">
              <Link href="/goals/create">
                <Plus size={16} aria-hidden="true" />
                New goal
              </Link>
            </Button>
          )
        }
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <p className="text-sm text-muted-foreground">{description}</p>
        {stats && stats.length > 0 && (
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {stats.map((stat) => (
              <div key={stat.label} className="flex items-baseline gap-1.5">
                <dt className="text-muted-foreground">{stat.label}</dt>
                <dd className="font-semibold tabular-nums text-foreground">{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  )
}
