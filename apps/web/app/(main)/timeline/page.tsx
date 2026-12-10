import { redirect } from "next/navigation"

// Merged into Growth › Progress (2026-12-10).
export default function TimelineRedirect() {
  redirect("/progress?tab=timeline")
}
