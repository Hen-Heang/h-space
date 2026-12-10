import { redirect } from "next/navigation"

// The Growth landing page only linked to its tabs, so Growth opens on Habits
// (2026-12-10). Kept as a redirect stub for old links.
export default function GrowthRedirect() {
  redirect("/growth/habits")
}
