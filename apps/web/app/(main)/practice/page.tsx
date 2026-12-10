import { redirect } from "next/navigation"

// Practice merged into Learning › Today (/learn) on 2026-12-10: both showed
// the same daily mission, so Today now runs it one item at a time. Kept as a
// redirect stub so old bookmarks and links still land on it.
export default function PracticeRedirect() {
  redirect("/learn")
}
