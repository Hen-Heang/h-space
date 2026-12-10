import { redirect } from "next/navigation"

import { redirectTarget, type PageSearchParams } from "@/lib/redirect-target"

// Listening lessons moved into Learning › Speak's Listening section (2026-12-10).
// Kept as a redirect stub so old bookmarks and links still work (same pattern
// as app/(main)/dashboard/page.tsx); the query string is carried over.
export default async function Redirect({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>
}) {
  redirect(redirectTarget("/korean-coach?section=listening", await searchParams))
}
