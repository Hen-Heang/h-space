import { redirect } from "next/navigation"

import { phrasebookRedirectTarget, type PageSearchParams } from "@/lib/redirect-target"

// The Phrasebook hub merged into Learning › Library (/vocab) on 2026-12-10:
// Phrases → ?type=phrases, ?mode=foundations → ?type=grammar, ?mode=reading
// → ?type=reading. Collections and practice stay at /phrasebook/*. Kept as a
// redirect stub so old bookmarks and links still work.
export default async function PhrasebookRedirect({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>
}) {
  redirect(phrasebookRedirectTarget(await searchParams))
}
