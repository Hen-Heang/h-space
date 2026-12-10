"use client"

import { Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"

import { GrowthTabs } from "@/components/growth/GrowthTabs"
import { AchievementsView } from "@/components/progress/AchievementsView"
import { KoreanHistoryView } from "@/components/progress/KoreanHistoryView"
import { StatsView } from "@/components/progress/StatsView"
import { TimelineView } from "@/components/progress/TimelineView"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  GROWTH_PAGE_WIDTH,
  PROGRESS_TABS,
  PROGRESS_TAB_LABELS,
  isKoreanStats,
  parseProgressTab,
  progressHref,
  type ProgressTab,
} from "@/lib/growth/views"
import { cn } from "@/lib/utils"

// Growth › Progress (2026-12-10): Stats · Achievements · Timeline on one page,
// replacing /statistics, /achievements, /timeline and /history (now Stats ›
// Korean). The tab lives in the URL (`?tab=`), so links and refresh keep it.
export default function ProgressPage() {
  return (
    <div className={cn(GROWTH_PAGE_WIDTH, "pb-12")}>
      <GrowthTabs />
      <Suspense fallback={null}>
        <ProgressContent />
      </Suspense>
    </div>
  )
}

function ProgressContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tab = parseProgressTab(searchParams)
  const korean = isKoreanStats(searchParams)

  return (
    <div className="space-y-6">
      <Tabs
        value={tab}
        onValueChange={(next) => router.push(progressHref(next as ProgressTab), { scroll: false })}
      >
        <TabsList
          aria-label="Progress views"
          className="no-scrollbar w-fit max-w-full overflow-x-auto"
        >
          {PROGRESS_TABS.map((t) => (
            <TabsTrigger key={t} value={t}>
              {PROGRESS_TAB_LABELS[t]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tab === "stats" && (
        <>
          <Tabs
            value={korean ? "korean" : "overview"}
            onValueChange={(next) =>
              router.push(progressHref("stats", next === "korean" ? "korean" : undefined), {
                scroll: false,
              })
            }
          >
            <TabsList aria-label="Stats views" className="w-fit max-w-full">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="korean">Korean</TabsTrigger>
            </TabsList>
          </Tabs>
          {korean ? <KoreanHistoryView /> : <StatsView />}
        </>
      )}
      {tab === "achievements" && <AchievementsView />}
      {tab === "timeline" && <TimelineView />}
    </div>
  )
}
