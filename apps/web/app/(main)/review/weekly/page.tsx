import { redirect } from "next/navigation"

// Merged into Growth › Reflect as a template (2026-12-10).
export default function ReviewWeeklyRedirect() {
  redirect("/growth/journal?template=weekly")
}
