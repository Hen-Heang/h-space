import { redirect } from "next/navigation"

// Reading is a filter in Learning › Library (/vocab?type=reading) since
// 2026-12-10 (it was a Phrasebook mode before). Units stay at /reading/[id].
// Kept as a redirect stub so old bookmarks and links still work.
export default function ReadingRedirect() {
  redirect("/vocab?type=reading")
}
