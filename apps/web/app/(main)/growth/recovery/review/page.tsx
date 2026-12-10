import { redirect } from "next/navigation"

// The weekly review is a section of Recovery › Insights (2026-12-10).
export default function RecoveryReviewRedirect() {
  redirect("/growth/recovery/insights?section=review")
}
