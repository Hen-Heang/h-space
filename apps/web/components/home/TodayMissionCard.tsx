import Link from "next/link"
import { CheckCircle2, PartyPopper, Sparkles } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { missionItemSummary } from "@/lib/learning/mission-item-display"
import { skillLabel } from "@/lib/learning/skills"
import { cn } from "@/lib/utils"
import type { DailyMission } from "@/lib/api"

export function TodayMissionCard({
  mission,
  loading,
  error,
}: {
  mission: DailyMission | null
  loading: boolean
  error: boolean
}) {
  if (loading) return <Skeleton className="h-64 w-full rounded-lg sm:h-56" />

  if (error || !mission) {
    return (
      <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-5 py-4 text-sm text-destructive">
        Couldn&apos;t load today&apos;s practice. Try refreshing.
      </div>
    )
  }

  const items = mission.items
  const completedCount = items.filter((i) => i.status === "completed").length
  const allDone = items.length > 0 && completedCount === items.length
  const focusLabels = mission.focusSkillCodes.slice(0, 2).map(skillLabel)

  return (
    <div className="app-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            {allDone ? <PartyPopper size={18} /> : <Sparkles size={18} />}
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Today&apos;s Korean</p>
            <p className="text-sm font-medium text-foreground">
              {mission.estimatedMinutes} min
              {focusLabels.length > 0 ? ` · ${focusLabels.join(", ")}` : ""}
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
            {completedCount}/{items.length}
          </span>
        )}
      </div>

      {items.length > 0 && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(completedCount / items.length) * 100}%` }}
          />
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {items.map((item) => {
          const done = item.status === "completed"
          return (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-2 text-sm",
                done ? "text-muted-foreground/60 line-through" : "text-foreground",
              )}
            >
              <CheckCircle2
                size={15}
                className={cn("shrink-0", done ? "text-success" : "text-muted-foreground/40")}
              />
              {missionItemSummary(item)}
            </li>
          )
        })}
      </ul>

      {mission.reason && (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Based on {mission.reason.charAt(0).toLowerCase() + mission.reason.slice(1)}
        </p>
      )}

      <Link
        href="/practice"
        className="mt-5 flex h-11 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {allDone ? "Practice again" : "Start today's practice"}
      </Link>
    </div>
  )
}
