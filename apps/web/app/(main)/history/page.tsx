import { redirect } from "next/navigation"

// Korean correction history moved to Growth › Progress › Stats (2026-12-10).
export default function HistoryRedirect() {
  redirect("/progress?part=korean")
}
