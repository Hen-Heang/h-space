"use client"

import { GoalsHubHeader } from "@/components/goals/hub/GoalsHubHeader"
import { TodaysTasks } from "@/components/goals/TodaysTasks"

// The single canonical home for the full, interactive Today's Tasks
// experience (composer, goal filter, mark-all/undo) and the Planner's landing
// page. New goal lives on the Goals tab; this page's header action links to
// Calendar ("Upcoming tasks") for work dated after today.
export default function GoalsTasksPage() {
  return (
    <div className="space-y-6 pb-12">
      <GoalsHubHeader
        description="Today's tasks, plus anything unfinished from earlier days."
        action="upcoming-tasks"
      />
      <TodaysTasks />
    </div>
  )
}
