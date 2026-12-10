import { redirect } from "next/navigation"

export default function LearnTodayAliasPage() {
  redirect("/learn?view=plan")
}
