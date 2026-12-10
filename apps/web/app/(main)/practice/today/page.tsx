import { redirect } from "next/navigation"

// The weekday study plan now opens inside Learning › Today (/learn?view=plan)
// since 2026-12-10. Kept as a redirect stub for old bookmarks and links.
export default function PracticeTodayRedirect() {
  redirect("/learn?view=plan")
}
