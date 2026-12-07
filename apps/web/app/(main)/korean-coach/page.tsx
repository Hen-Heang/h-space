"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { BookOpenCheck, Drama, Flame, Headphones, Mic, Settings2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { ChatGptPracticeCard } from "@/components/korean-coach/ChatGptPracticeCard"
import { WorkspaceTabs } from "@/components/layout/WorkspaceTabs"
import { useAiEnabled } from "@/components/providers/ai-features"
import { Badge } from "@/components/ui/badge"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Skeleton } from "@/components/ui/skeleton"
import { useSessionTimer } from "@/hooks/useSessionTimer"
import { getApiErrorMessage, koreanCoachApi, type KoreanCoachDashboard } from "@/lib/api"

// Korean Coach leads with one recommended scenario and one CTA — "Start
// speaking" — so reaching speaking practice takes about one tap. Stats,
// the full recent-session list, and account-management actions (delete
// history) moved to /korean-coach/history and /korean-coach/preferences;
// see docs/HENGO_SMART_LEARNING_PLAN.md for the reasoning.
export default function KoreanCoachDashboardPage() {
  return (
    <div className="space-y-5 pb-14">
      <WorkspaceTabs sectionId="learn" />
      <KoreanCoachDashboard />
      {/* Outside the dashboard's loading/error branches: it needs no data,
          so it stays available when Coach data or the AI routes don't. */}
      <div className="mx-auto max-w-2xl">
        <ChatGptPracticeCard />
      </div>
    </div>
  )
}

function KoreanCoachDashboard() {
  useSessionTimer("korean_coach")
  // Voice practice and Listening use AI; while it is off (SEC-01A) they're not
  // offered here. History, mistakes and the ChatGPT practice card still work.
  const aiEnabled = useAiEnabled()
  const [dashboard, setDashboard] = useState<KoreanCoachDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    koreanCoachApi
      .getDashboard()
      .then((data) => {
        if (active) setDashboard(data)
      })
      .catch((cause) => {
        if (active) {
          setError(
            getApiErrorMessage(
              cause,
              "Korean Coach could not load. Apply the latest Supabase migration, then try again.",
            ),
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-5" aria-label="Loading Korean Coach">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-11 w-64 rounded-full" />
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-11 rounded-xl border border-border bg-background px-5 text-sm font-bold text-foreground transition-colors hover:bg-accent"
        >
          Try again
        </button>
      </div>
    )
  }

  const scenario = dashboard.recommendedScenario
  const whyThis = scenario.learningObjectives.slice(0, 2)
  const mistakeCount = dashboard.frequentMistakes.length

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">Korean Coach</h2>
        <Link
          href="/korean-coach/preferences"
          aria-label="Korean Coach preferences"
          className="flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent"
        >
          <Settings2 size={18} />
        </Link>
      </div>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      <div className="app-surface p-6 sm:p-8">
        <p className="text-xs font-medium text-muted-foreground">Recommended for you</p>
        <p lang="ko" className="mt-3 text-2xl font-bold leading-snug text-foreground">
          {scenario.koreanTitle}
        </p>
        <p className="mt-1 text-base font-medium text-muted-foreground">{scenario.englishTitle}</p>

        {whyThis.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {whyThis.map((reason) => (
              <Badge key={reason} variant="outline">
                {reason}
              </Badge>
            ))}
          </div>
        )}

        <p className="mt-4 text-xs font-semibold text-muted-foreground">
          {scenario.category === "workplace" ? "Workplace Korean" : "Daily Korean"} ·{" "}
          {scenario.estimatedMinutes} min
        </p>

        {aiEnabled ? (
          <Link
            href={`/korean-coach/practice/${scenario.id}`}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Mic size={16} />
            Start speaking
          </Link>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            Voice practice uses AI, which is switched off for now.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <CompactLink href="/korean-coach/scenarios" icon={Drama} label="Other scenarios" />
        {aiEnabled && <CompactLink href="/listening" icon={Headphones} label="Listening" />}
        <CompactLink
          href="/korean-coach/mistakes"
          icon={BookOpenCheck}
          label="Review mistakes"
          badge={mistakeCount > 0 ? mistakeCount : undefined}
        />
      </div>

      <div className="flex items-center justify-between gap-3 px-1">
        {dashboard.streak > 0 ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Flame size={13} className="shrink-0 text-orange-500" />
            {dashboard.streak} day streak
          </p>
        ) : (
          <span />
        )}
        <Link
          href="/korean-coach/history"
          className="text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Past sessions
        </Link>
      </div>
    </div>
  )
}

function CompactLink({
  href,
  icon: Icon,
  label,
  badge,
}: {
  href: string
  icon: LucideIcon
  label: string
  badge?: number
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3.5 py-2 text-xs font-semibold text-foreground shadow-sm outline-none transition-colors hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring/70"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon size={13} />
      </span>
      {label}
      {badge != null && (
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-semibold text-foreground">
          {badge}
        </span>
      )}
    </Link>
  )
}
