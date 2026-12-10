import { redirect } from "next/navigation"

// The debrief is a section of Recovery › Insights (2026-12-10).
export default function RecoveryDebriefRedirect() {
  redirect("/growth/recovery/insights?section=debrief")
}
