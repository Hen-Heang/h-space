"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"

import { WorkspaceTabs } from "@/components/layout/WorkspaceTabs"
import { useAiEnabled } from "@/components/providers/ai-features"
import { CoachSection } from "@/components/speak/CoachSection"
import { ExamPrep } from "@/components/speak/ExamPrep"
import { ListeningDrill } from "@/components/speak/ListeningDrill"
import { ListeningLessons } from "@/components/speak/ListeningLessons"
import { RoleplayScenarios } from "@/components/speak/RoleplayScenarios"
import { VoiceScenarios } from "@/components/speak/VoiceScenarios"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AI_ONLY_SPEAK_SECTIONS,
  SPEAK_SECTION_LABELS,
  SPEAK_SECTIONS,
  isListeningDrill,
  parseSpeakSection,
  speakHref,
  type SpeakSection,
} from "@/lib/learning/speak"
import { cn } from "@/lib/utils"

// Learning › Speak (2026-12-10). One page for speaking and listening practice:
// Korean Coach, Listening (the old /listening lessons and the
// /korean-coach/listening sentence drill), Scenarios (/korean-coach/scenarios
// and the text role-plays from /scenarios) and Exam Prep (/interview). Those
// old URLs redirect here with ?section=. While AI is off (SEC-01A) the Speak
// tab is hidden, and this page shows one neutral note instead of an "AI is
// off" notice per section; Exam Prep stays usable.
export default function SpeakPage() {
  return (
    <div className="space-y-6 pb-14">
      <WorkspaceTabs sectionId="learn" />
      <Suspense fallback={null}>
        <SpeakContent />
      </Suspense>
    </div>
  )
}

function SpeakContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const aiEnabled = useAiEnabled()
  const section = parseSpeakSection(searchParams)
  const sections = SPEAK_SECTIONS.filter(
    (s) => aiEnabled || !AI_ONLY_SPEAK_SECTIONS.has(s) || s === section,
  )
  const sectionOff = !aiEnabled && AI_ONLY_SPEAK_SECTIONS.has(section)

  return (
    <div className="space-y-6">
      {/* A switcher with one choice says nothing, so it only shows with two or more. */}
      {sections.length > 1 && (
        <Tabs
          value={section}
          onValueChange={(next) => router.push(speakHref(next as SpeakSection), { scroll: false })}
        >
          <TabsList
            aria-label="Speak sections"
            className="no-scrollbar w-fit max-w-full overflow-x-auto"
          >
            {sections.map((s) => (
              <TabsTrigger key={s} value={s}>
                {SPEAK_SECTION_LABELS[s]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {!aiEnabled && (
        <p
          role="note"
          className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground"
        >
          Speaking and listening practice use AI, which is switched off for now. Exam Prep still
          works, and your saved mistakes are in the{" "}
          <Link
            href="/vocab?type=mistakes"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Library
          </Link>
          .
        </p>
      )}

      {sectionOff ? null : section === "coach" ? (
        <CoachSection />
      ) : section === "listening" ? (
        <ListeningSection drill={isListeningDrill(searchParams)} />
      ) : section === "scenarios" ? (
        <div className="space-y-10">
          <VoiceScenarios />
          <RoleplayScenarios />
        </div>
      ) : (
        <ExamPrep />
      )}
    </div>
  )
}

function ListeningSection({ drill }: { drill: boolean }) {
  const parts = [
    { key: "lessons", label: "Lessons", href: speakHref("listening"), current: !drill },
    {
      key: "drill",
      label: "Sentence drill",
      href: `${speakHref("listening")}&part=drill`,
      current: drill,
    },
  ]
  return (
    <div className="space-y-5">
      <nav aria-label="Listening practice" className="flex gap-2">
        {parts.map((part) => (
          <Link
            key={part.key}
            href={part.href}
            scroll={false}
            aria-current={part.current ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors",
              part.current
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {part.label}
          </Link>
        ))}
      </nav>
      {drill ? <ListeningDrill /> : <ListeningLessons />}
    </div>
  )
}
