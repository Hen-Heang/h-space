import { redirect } from "next/navigation"

import { redirectTarget, type PageSearchParams } from "@/lib/redirect-target"

// Check-in history is a section of Recovery › Insights (2026-12-10);
// `?habitId=` is kept.
export default async function RecoveryCheckInsRedirect({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>
}) {
  redirect(redirectTarget("/growth/recovery/insights?section=history", await searchParams))
}
