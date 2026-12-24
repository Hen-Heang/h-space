"use client"

import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { CheckCircle2, Circle } from "lucide-react"

import { CATEGORY_ICONS } from "@/components/habits/categoryMeta"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { RowList } from "@/components/ui/row-list"
import { toCheckinDate, useHabitCheckins, useHabits } from "@/hooks/useHabits"
import { isDoneOn } from "@/lib/habits"
import type { Habit } from "@/lib/types"
import { cn } from "@/lib/utils"

import { DashboardNote } from "./dashboard-card"
import { CompactSummary, HOME_LINK, HOME_ROW } from "./home-primitives"

const VISIBLE_LIMIT = 5

function HabitCheckinRow({ habit }: { habit: Habit }) {
  const { checkins, currentStreak, loading, loadFailed, refetch, pendingDates, toggleCheckin } =
    useHabitCheckins(habit.id, habit.startedAt)
  const today = toCheckinDate()
  const doneToday = isDoneOn(checkins, today)
  const Icon = CATEGORY_ICONS[habit.category]

  // Unknown isn't "not done": no circle to tap until the check-ins are here.
  if (loadFailed)
    return (
      <li className={HOME_ROW}>
        <Icon size={18} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-words text-base text-foreground">{habit.label}</p>
          <p role="alert" className="text-sm text-destructive">
            Couldn&apos;t load today&apos;s check-in.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          aria-label={`Try again to load ${habit.label}`}
          onClick={() => void refetch()}
        >
          Try again
        </Button>
      </li>
    )

  return (
    // No entrance animation: rows are simply there on page load. `layout`
    // still smooths reflow when a row's content changes.
    <motion.li layout className={HOME_ROW}>
      {/* Neutral category icon — one accent colour per screen, not one per habit. */}
      <Icon size={18} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      <span
        className={cn(
          "line-clamp-2 min-w-0 flex-1 break-words text-base text-foreground",
          doneToday && "text-muted-foreground line-through decoration-muted-foreground/50",
        )}
      >
        {habit.label}
      </span>
      {/* Plain text, not a flame: on Home the flame means the learning streak. */}
      {!loading && currentStreak > 0 && (
        <span
          className="shrink-0 text-sm tabular-nums text-muted-foreground"
          aria-label={`${currentStreak}-day streak`}
        >
          {currentStreak === 1 ? "1 day" : `${currentStreak} days`}
        </span>
      )}
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        aria-label={
          doneToday
            ? `Undo today's check-in for ${habit.label}`
            : `Check in ${habit.label} for today`
        }
        onClick={() => void toggleCheckin(today)}
        disabled={loading}
        aria-busy={pendingDates.has(today) || undefined}
        className="-my-1 flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-primary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        <AnimatePresence mode="wait" initial={false}>
          {doneToday ? (
            <motion.span
              key="done"
              initial={{ scale: 0.5, rotate: -45, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
            >
              <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="todo"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
            >
              {/* Inherits the button's colour, so it turns accent on hover like task rows. */}
              <Circle className="size-5" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </motion.li>
  )
}

/**
 * Compact "Today's habit check-ins" widget — one toggle per active habit
 * (mirrors HabitCard's per-item useHabitCheckins usage, just condensed to a
 * single row). Capped so a long habit list stays scannable; the rest are one
 * link away. A habit checked in by mistake is undone by tapping it again.
 */
export function TodayHabitCheckins() {
  const { activeHabits, loading, loadFailed } = useHabits()
  const visible = activeHabits.slice(0, VISIBLE_LIMIT)
  const remaining = Math.max(0, activeHabits.length - VISIBLE_LIMIT)

  return (
    <CompactSummary title="Habits today" action={{ href: "/growth/habits", label: "All habits" }}>
      {loading ? (
        <div className="space-y-2 py-1">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      ) : loadFailed ? (
        <DashboardNote tone="error">Couldn&apos;t load your habits.</DashboardNote>
      ) : activeHabits.length === 0 ? (
        <DashboardNote>
          No active habits yet.{" "}
          <Link href="/growth/habits" className="font-medium text-primary hover:underline">
            Add one
          </Link>
        </DashboardNote>
      ) : (
        <>
          <RowList>
            {visible.map((habit) => (
              <HabitCheckinRow key={habit.id} habit={habit} />
            ))}
          </RowList>
          {remaining > 0 && (
            <Link href="/growth/habits" className={`${HOME_LINK} mt-1`}>
              +{remaining} more habit{remaining === 1 ? "" : "s"}
            </Link>
          )}
        </>
      )}
    </CompactSummary>
  )
}
