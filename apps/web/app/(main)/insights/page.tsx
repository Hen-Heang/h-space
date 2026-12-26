"use client"

import { Suspense } from "react"

import { GrowthTabs } from "@/components/growth/GrowthTabs"
import { InsightsView } from "@/components/insights/InsightsView"
import { GROWTH_PAGE_WIDTH } from "@/lib/growth/views"
import { cn } from "@/lib/utils"

// Insights (Hengo V2, 2026-12-26): the week at a glance, plus a short
// reflection. It is the first tab of the workspace that used to be called
// Growth; Progress (stats, achievements, timeline), Reflect, Habits and
// Recovery are the tabs beside it, at the URLs they always had.
export default function InsightsPage() {
  return (
    <div className={cn(GROWTH_PAGE_WIDTH, "pb-12")}>
      <GrowthTabs />
      <Suspense fallback={null}>
        <InsightsView />
      </Suspense>
    </div>
  )
}
