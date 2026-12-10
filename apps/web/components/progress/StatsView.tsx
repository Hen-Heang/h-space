"use client"

import Link from "next/link"
import { motion } from "motion/react"
import dynamic from "next/dynamic"

import { FeatureBreakdown } from "@/components/progress/FeatureBreakdown"
import { PhrasebookStatsCard } from "@/components/phrasebook/PhrasebookStatsCard"
import { Skeleton } from "@/components/ui/skeleton"
import { useAchievementSummary } from "@/hooks/useAchievementSummary"
import { useProgress } from "@/hooks/useProgress"
import { progressHref } from "@/lib/growth/views"
import { containerVariants, itemVariants } from "@/lib/motion"

// recharts is heavy; defer it so the shell + above-the-fold cards paint
// first, then the weekly graph streams in — same pattern as /home, /dashboard.
const ProgressChart = dynamic(
  () => import("@/components/dashboard/ProgressChart").then((m) => m.ProgressChart),
  {
    ssr: false,
    loading: () => <div className="h-64 w-full animate-pulse rounded-lg bg-muted/20" />,
  },
)

/**
 * Progress › Stats (the old /statistics): practice time, streak and XP across
 * every feature. The level comes from the summary query Achievements and the
 * header badge share.
 */
export function StatsView() {
  const { chartData, error, loading, stats } = useProgress()
  const { data: summary } = useAchievementSummary()

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    )
  }

  const tiles = [
    { label: "Streak", value: `${stats.streakDays} days`, href: progressHref("stats", "korean") },
    { label: "This week", value: `${stats.weeklyMinutes}m`, href: progressHref("timeline") },
    {
      label: "Level",
      value: summary ? `${summary.level.level} · ${summary.level.totalXp} XP` : "—",
      href: progressHref("achievements"),
    },
  ]

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-6"
    >
      <motion.dl variants={itemVariants} className="grid grid-cols-3 gap-3">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            href={tile.href}
            className="min-w-0 rounded-lg border border-border bg-card p-3 shadow-sm outline-none transition-colors hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring sm:p-4"
          >
            <dt className="text-xs font-medium text-muted-foreground">{tile.label}</dt>
            <dd className="mt-1 truncate text-base font-semibold tabular-nums text-foreground">
              {tile.value}
            </dd>
          </Link>
        ))}
      </motion.dl>

      <motion.div variants={itemVariants} className="grid gap-5">
        <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Weekly practice time</h2>
          <div className="mt-4">
            <ProgressChart data={chartData} />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">Activity by feature (30d)</h2>
          <div className="mt-4">
            <FeatureBreakdown />
          </div>
        </div>
      </motion.div>

      <motion.div
        variants={itemVariants}
        className="rounded-lg border border-border bg-card p-5 shadow-sm"
      >
        <h2 className="text-base font-semibold text-foreground">Phrasebook</h2>
        <div className="mt-4">
          <PhrasebookStatsCard />
        </div>
      </motion.div>

      {error ? (
        <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-5 py-4 text-center text-sm font-semibold text-destructive">
          {error}
        </p>
      ) : null}
    </motion.div>
  )
}
