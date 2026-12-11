"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { DailyStudyPlanPage } from "@/components/daily-study/DailyStudyPlanPage"
import { WorkspaceTabs } from "@/components/layout/WorkspaceTabs"
import { LearningSubjects } from "@/components/learn/LearningSubjects"
import { LibraryList } from "@/components/learn/LibraryList"
import { PracticeSession } from "@/components/learn/PracticeSession"
import { QuickAccessGrid } from "@/components/learn/QuickAccessGrid"
import { StudySkillSummary } from "@/components/learn/StudySkillSummary"
import { TodayLessonCard } from "@/components/learn/TodayLessonCard"
import { WorkFocusCard } from "@/components/learn/WorkFocusCard"
import { Button } from "@/components/ui/button"
import { useSkillMastery } from "@/hooks/useSkillMastery"
import { useVocab } from "@/hooks/useVocab"
import { summarizeStudyGroups } from "@/lib/learning/skill-groups"

// Learning › Today — where the Learning workspace opens (2026-12-11): the
// daily mission first, then the next Foundations lesson. It merges the old Learning Hub and Practice pages
// (2026-12-10): both showed the same daily mission (useDailyMission), so it is
// shown once, as the one-item-at-a-time practice flow. The weekday study plan
// (/practice/today before) opens here as ?view=plan. Every number comes from
// an existing query cache — the mission, the vocab deck (shared with the
// practice flow's own preview, so it's fetched once) and skill mastery.
export default function LearnPage() {
  return (
    <div className="space-y-6 pb-12">
      <div className="space-y-3">
        <WorkspaceTabs sectionId="learn" />
        <p className="text-sm text-muted-foreground">
          Korean for work and daily life — today&apos;s practice, one step at a time.
        </p>
      </div>
      <Suspense fallback={null}>
        <TodayContent />
      </Suspense>
    </div>
  )
}

function TodayContent() {
  const searchParams = useSearchParams()
  const { mastery, loading: masteryLoading } = useSkillMastery()
  const { dueCount, loading: dueLoading } = useVocab()

  if (searchParams.get("view") === "plan") {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" className="-ml-3">
          <Link href="/learn">
            <ArrowLeft aria-hidden="true" />
            Today&apos;s practice
          </Link>
        </Button>
        <DailyStudyPlanPage />
      </div>
    )
  }

  const groups = summarizeStudyGroups(mastery)
  const vocabDue = dueLoading ? null : dueCount

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <PracticeSession />
        <div className="space-y-6">
          <TodayLessonCard />
          <WorkFocusCard />
          <QuickAccessGrid vocabDue={vocabDue} />
          <StudySkillSummary groups={groups} loading={masteryLoading} />
        </div>
      </div>
      <LibraryList />
      <LearningSubjects />
    </div>
  )
}
