import { redirect } from "next/navigation"

// The daily check-in is part of Recovery › Today (2026-12-10).
export default function RecoveryCheckInRedirect() {
  redirect("/growth/recovery#check-in")
}
