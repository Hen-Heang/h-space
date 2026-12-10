import { redirect } from "next/navigation"

// Merged into Growth › Progress (2026-12-10).
export default function AchievementsRedirect() {
  redirect("/progress?tab=achievements")
}
