import { redirect } from "next/navigation"

import { redirectTarget, type PageSearchParams } from "@/lib/redirect-target"

// Saved mistakes moved into Learning › Library's Mistakes filter (2026-12-10).
// Kept as a redirect stub so old bookmarks and links still work (same pattern
// as app/(main)/dashboard/page.tsx); the query string is carried over.
export default async function Redirect({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>
}) {
  redirect(redirectTarget("/vocab?type=mistakes", await searchParams))
}
