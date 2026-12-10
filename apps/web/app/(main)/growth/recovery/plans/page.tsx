import { redirect } from "next/navigation"

import { redirectTarget, type PageSearchParams } from "@/lib/redirect-target"

// Merged into Recovery › Plan (2026-12-10); `?habitId=` is kept.
export default async function RecoveryPlansRedirect({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>
}) {
  redirect(redirectTarget("/growth/recovery/plan", await searchParams))
}
