import { redirect } from "next/navigation"

// Triggers are a section of Recovery › Plan (2026-12-10).
export default function RecoveryTriggersRedirect() {
  redirect("/growth/recovery/plan#triggers")
}
