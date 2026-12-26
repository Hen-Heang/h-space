"use client"

import { useQuery } from "@tanstack/react-query"
import { motion } from "motion/react"

import { MorningBriefView } from "@/components/review/MorningBriefView"
import { ReviewLoadError } from "@/components/review/ReviewLoadError"
import { Skeleton } from "@/components/ui/skeleton"
import { habitsApi } from "@/lib/api"
import { useGoals } from "@/hooks/useGoals"
import { useHabits } from "@/hooks/useHabits"
import { useProgress } from "@/hooks/useProgress"
import { useReminders } from "@/hooks/useReminders"
import { useSessionTimer } from "@/hooks/useSessionTimer"
import { useTodaysTasks } from "@/hooks/useTodaysTasks"
import { getUserId } from "@/lib/auth-store"
import { toLocalDateString } from "@/lib/date-utils"
import { buildMorningBrief } from "@/lib/review"
import { containerVariants } from "@/lib/motion"

/** Reflect › Morning (the old /review/morning): the plan for today. */
export function MorningReview() {
  useSessionTimer("review")
  const userId = getUserId()
  const today = toLocalDateString(new Date())

  const { stats, loading: progressLoading, loadFailed: progressFailed } = useProgress()
  const { allGoals, isLoading: goalsLoading, loadFailed: goalsFailed } = useGoals()
  const { activeHabits, loading: habitsLoading, loadFailed: habitsFailed } = useHabits()
  const {
    reminders,
    loading: remindersLoading,
    loadFailed: remindersFailed,
  } = useReminders({ status: "active" })
  const {
    groups,
    completedCount,
    totalCount,
    loading: tasksLoading,
    loadFailed: tasksFailed,
  } = useTodaysTasks()

  const {
    data: todaysCheckins = [],
    isPending: checkinsLoading,
    isLoadingError: checkinsFailed,
  } = useQuery({
    queryKey: ["review", "habit-checkins-today", userId, today],
    queryFn: () => habitsApi.getCheckinsInRange({ from: today, to: today }),
    enabled: userId != null,
  })

  const loading =
    progressLoading ||
    goalsLoading ||
    habitsLoading ||
    remindersLoading ||
    tasksLoading ||
    checkinsLoading
  const failed =
    progressFailed ||
    goalsFailed ||
    habitsFailed ||
    remindersFailed ||
    tasksFailed ||
    checkinsFailed

  return (
    <motion.div initial="hidden" animate="visible" variants={containerVariants}>
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : failed ? (
        <ReviewLoadError />
      ) : (
        <MorningBriefView
          brief={buildMorningBrief({
            streakDays: stats.streakDays,
            taskCounts: {
              overdueCount: groups.overdue.length,
              scheduledCount: groups.scheduled.length,
              anytimeCount: groups.anytime.length,
              completedCount,
              totalCount,
            },
            activeHabits,
            todaysCheckins,
            reminders,
            goals: allGoals,
          })}
        />
      )}
    </motion.div>
  )
}
