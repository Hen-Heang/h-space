import { redirect } from "next/navigation"

// Foundations is the Grammar filter in Learning › Library
// (/vocab?type=grammar) since 2026-12-10; lessons stay at /learn/[lessonId].
// Kept as a redirect stub so old bookmarks and links still work.
export default function FoundationsRedirect() {
  redirect("/vocab?type=grammar")
}
