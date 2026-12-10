import { redirect } from "next/navigation"

// Merged into Growth › Reflect as a template (2026-12-10).
export default function ReviewMorningRedirect() {
  redirect("/growth/journal?template=morning")
}
