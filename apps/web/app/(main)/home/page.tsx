"use client"

import Link from "next/link"

import { ActiveGoalsCard } from "@/components/home/ActiveGoalsCard"
import { AppShortcut, HOME_LINK } from "@/components/home/home-primitives"
import { TodayHabitCheckins } from "@/components/home/TodayHabitCheckins"
import { TodayTasksCard } from "@/components/home/TodayTasksCard"
import { PageSection } from "@/components/ui/page-section"
import { useAppDay } from "@/hooks/useAppDay"
import { useProfileImage } from "@/hooks/useProfileImage"
import { useVocabDueCount } from "@/hooks/useVocab"
import { FLASHCARD_REVIEW_HREF, flashcardReviewLabel } from "@/lib/home-dashboard"
import { navItem } from "@/lib/navigation"

const financeItem = navItem("apps-luyra")
const vocabItem = navItem("learn-vocab")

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
// Home answers "what needs my attention today?": today's tasks first, then
// habits to check in, then goals, then two compact links to the other daily
// destinations — Finance and flashcard review. (Quick capture was removed on
// 2026-12-11.) Widgets read existing query caches; there is no
// dashboard-specific endpoint or table.

export default function HomePage() {
  // The date and greeting below are worked out while rendering.
  useAppDay()
  // Shares the avatar's cached profile fetch; no name yet → plain greeting.
  const { firstName } = useProfileImage()
  // Same cached count Vocabulary uses; shown only once it is known and > 0.
  const { dueCount, known: dueKnown } = useVocabDueCount()

  return (
    <div className="space-y-8">
      <header>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{getTodayLabel()}</p>
          {/* The shell header owns the page's h1 ("Overview"). */}
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {firstName ? `${getGreeting()}, ${firstName}` : getGreeting()}
          </h2>
        </div>
      </header>

      <PageSection
        title="Today"
        action={
          <Link href="/goals/tasks" className={HOME_LINK}>
            All tasks
          </Link>
        }
      >
        <TodayTasksCard />
      </PageSection>

      <TodayHabitCheckins />

      <ActiveGoalsCard />

      {/* Two real destinations, no catalog: Finance's own landing page and
          Vocabulary opened straight into the next due flashcard batch. */}
      <nav aria-label="Daily shortcuts">
        <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          <AppShortcut href={financeItem.href} title="Finance" icon={financeItem.icon} />
          <AppShortcut
            href={FLASHCARD_REVIEW_HREF}
            title={flashcardReviewLabel(dueCount, dueKnown)}
            icon={vocabItem.icon}
          />
        </ul>
      </nav>
    </div>
  )
}
