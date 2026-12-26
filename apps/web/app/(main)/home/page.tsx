"use client"

import Link from "next/link"

import { FocusGoalCard } from "@/components/home/FocusGoalCard"
import { HOME_LINK } from "@/components/home/home-primitives"
import { LearningCard } from "@/components/home/LearningCard"
import { TodayHabitCheckins } from "@/components/home/TodayHabitCheckins"
import { TodayTasksCard } from "@/components/home/TodayTasksCard"
import { WeekSummary } from "@/components/home/WeekSummary"
import { PageSection } from "@/components/ui/page-section"
import { useAppDay } from "@/hooks/useAppDay"
import { useProfileImage } from "@/hooks/useProfileImage"

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function getTodayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  })
}

// ─── Page ──────────────────────────────────────────────────────────────────────
//
// Home answers "what should I focus on today?" in four sections and no more
// (Hengo V2, 2026-12-26): the current focus goal with its next step, today —
// up to three tasks, then the habits to check in — today's practice, and the
// week in four numbers. Finance, the goal list and everything else are one tap
// away in the navigation, not repeated here. Widgets read existing query
// caches; there is no dashboard-specific endpoint or table.

export default function HomePage() {
  // The date and greeting below are worked out while rendering.
  useAppDay()
  // Shares the avatar's cached profile fetch; no name yet → plain greeting.
  const { firstName } = useProfileImage()

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <header>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{getTodayLabel()}</p>
          {/* The shell header owns the page's h1 ("Home"). */}
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {firstName ? `${getGreeting()}, ${firstName}` : getGreeting()}
          </h2>
        </div>
      </header>

      <FocusGoalCard />

      <PageSection
        title="Today"
        action={
          <Link href="/goals/tasks" className={HOME_LINK}>
            View all
          </Link>
        }
      >
        <TodayTasksCard />
        {/* Part of Today, not a fifth section: checking in is a thing to do today. */}
        <div className="mt-4">
          <TodayHabitCheckins />
        </div>
      </PageSection>

      <LearningCard />

      <WeekSummary />
    </div>
  )
}
