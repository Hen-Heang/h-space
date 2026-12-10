"use client"

import dynamic from "next/dynamic"

import { GoalsHubNav } from "@/components/goals/hub/GoalsHubNav"
import { Skeleton } from "@/components/ui/skeleton"

// The calendar is heavy (date-grid + recharts-free but large). Load it on the
// client after first paint so the page shell appears immediately.
function CalendarSkeleton() {
  return (
    <div className="flex h-full w-full flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="min-h-0 flex-1 rounded-lg" />
    </div>
  )
}

const Calendar = dynamic(() => import("@/components/calendar/Calendar").then((m) => m.Calendar), {
  ssr: false,
  loading: () => <CalendarSkeleton />,
})

// Standalone all-task calendar. The same component is embedded in a goal's
// schedule, while this primary route opts into the full workspace treatment:
// the Planner's tabs on top, the calendar owning every remaining pixel. The
// content is capped at the same max-w-6xl as the other Planner pages (the
// shell itself is full-bleed on this route).
export default function CalendarPage() {
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col">
      <div className="shrink-0 px-4 pt-3 sm:px-6 lg:px-8">
        <GoalsHubNav />
      </div>
      <div className="min-h-0 flex-1">
        <Calendar fullBleed />
      </div>
    </div>
  )
}
