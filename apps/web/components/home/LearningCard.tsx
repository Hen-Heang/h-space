"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PageSection } from "@/components/ui/page-section"
import { Skeleton } from "@/components/ui/skeleton"
import { useCorrectionsDueCount } from "@/hooks/useInsights"
import { useVocabDueCount } from "@/hooks/useVocab"
import { useVocabQueue } from "@/hooks/useVocabQueue"
import { DAILY_CORRECTION_SESSION } from "@/lib/insights"

import { HOME_LINK } from "./home-primitives"

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`

/**
 * Home's Learning section: today's practice as one sitting — never the whole
 * backlog. Words follow the learner's daily review cap (`useVocabQueue`, 10 by
 * default) and corrections are capped at three; anything past that stays due
 * and is mentioned once, quietly, with its real count.
 *
 * Two count-only requests (no cards are loaded), and no mission is created by
 * looking at Home — "Start practice" opens Learn, which owns the session.
 * A count that failed to load is left out, never shown as zero.
 */
export function LearningCard() {
  const vocab = useVocabDueCount()
  const corrections = useCorrectionsDueCount()
  const queue = useVocabQueue(vocab.dueCount)

  const loading = vocab.loading || corrections.loading
  const words = vocab.known ? queue.todayCount : null
  const mistakes = corrections.known
    ? Math.min(corrections.dueCount, DAILY_CORRECTION_SESSION)
    : null
  const laterWords = vocab.known ? queue.catchUpCount : 0
  const nothingKnown = words == null && mistakes == null
  // Only when both counts loaded: a count that failed is unknown, not zero.
  const nothingDue = words === 0 && mistakes === 0
  const partlyKnown = !nothingKnown && (words == null || mistakes == null)

  const parts = [
    words != null && words > 0 ? plural(words, "word") : null,
    mistakes != null && mistakes > 0 ? plural(mistakes, "correction") : null,
    "1 speaking practice",
  ].filter(Boolean)

  return (
    <PageSection
      title="Learning"
      action={
        <Link href="/learn" className={HOME_LINK}>
          Open Learn
        </Link>
      }
    >
      <div className="app-surface p-4 sm:p-5">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-5 w-1/2 rounded-md" />
            <Skeleton className="h-11 w-40 rounded-md" />
          </div>
        ) : (
          <>
            <p className="text-xs font-medium text-muted-foreground">Today&apos;s practice</p>
            <p className="mt-1 text-base font-medium text-foreground">
              {nothingKnown
                ? "Korean practice"
                : nothingDue && queue.capReached
                  ? "Today's reviews are done"
                  : nothingDue
                    ? "Nothing due — a short speaking practice keeps the habit"
                    : parts.join(" · ")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {nothingKnown
                ? "Couldn't load what's due right now. Your practice is still there in Learn."
                : partlyKnown
                  ? "Couldn't load everything that's due right now."
                  : laterWords > 0
                    ? `${laterWords.toLocaleString()} more ${laterWords === 1 ? "word is" : "words are"} due and can wait — one sitting at a time.`
                    : "About ten minutes."}
            </p>
            <Button asChild className="mt-4 w-full sm:w-auto">
              <Link href="/learn">
                Start practice
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </>
        )}
      </div>
    </PageSection>
  )
}
