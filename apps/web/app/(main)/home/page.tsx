"use client"

import Link from "next/link"
import { Plus } from "lucide-react"

import { ActiveGoalsCard } from "@/components/home/ActiveGoalsCard"
import { AppShortcut, HOME_LINK } from "@/components/home/home-primitives"
import { TodayTasksCard } from "@/components/home/TodayTasksCard"
import { Button } from "@/components/ui/button"
import { PageSection } from "@/components/ui/page-section"
import { useProfileImage } from "@/hooks/useProfileImage"
import { useVocabDueCount } from "@/hooks/useVocab"
import { FLASHCARD_REVIEW_HREF, flashcardReviewLabel } from "@/lib/home-dashboard"
import { navItem } from "@/lib/navigation"
import { openQuickCapture } from "@/lib/quick-capture-bus"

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
// Home answers "what needs my attention today?": Quick capture (undated, to
// the Inbox) and today's tasks first, then goals, then two compact links to
// the other daily destinations — Finance and flashcard review. Widgets read
// existing query caches; there is no dashboard-specific endpoint or table.

export default function HomePage() {
  // Shares the avatar's cached profile fetch; no name yet → plain greeting.
  const { firstName } = useProfileImage()
  // Same cached count Vocabulary uses; shown only once it is known and > 0.
  const { dueCount, known: dueKnown } = useVocabDueCount()

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{getTodayLabel()}</p>
          {/* The shell header owns the page's h1 ("Overview"). */}
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {firstName ? `${getGreeting()}, ${firstName}` : getGreeting()}
          </h2>
        </div>
        {/* Quick capture saves an undated item to the Inbox; a task for today
            is added in the Today section's Tasks page instead. */}
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={openQuickCapture} className="gap-1.5">
            <Plus size={16} aria-hidden="true" />
            Quick capture
          </Button>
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
