import { redirect } from "next/navigation"

import { redirectTarget, type PageSearchParams } from "@/lib/redirect-target"

// Text role-play scenarios moved into Learning › Speak's Scenarios section (2026-12-10).
// Kept as a redirect stub so old bookmarks and links still work (same pattern
// as app/(main)/dashboard/page.tsx); the query string is carried over.
export default async function Redirect({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>
}) {
  redirect(redirectTarget("/korean-coach?section=scenarios", await searchParams))
}
