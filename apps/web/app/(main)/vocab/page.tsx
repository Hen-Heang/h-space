"use client"

import { Suspense, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Plus, Search, X } from "lucide-react"
import { motion } from "motion/react"
import { toast } from "sonner"

import { WorkspaceTabs } from "@/components/layout/WorkspaceTabs"
import { FoundationsHome } from "@/components/learn/FoundationsHome"
import { PhrasebookHome } from "@/components/phrasebook/PhrasebookHome"
import { ReadingHome } from "@/components/reading/ReadingHome"
import { Button } from "@/components/ui/button"
import { ChipSelect } from "@/components/ui/chip-select"
import { ErrorBanner } from "@/components/ui/error-banner"
import { Input } from "@/components/ui/input"
import { AddWordsDialog } from "@/components/vocab/AddWordsDialog"
import { CoreKoreanPanel } from "@/components/vocab/CoreKoreanPanel"
import { EssentialBooksPanel } from "@/components/vocab/EssentialBooksPanel"
import { MistakesPanel } from "@/components/vocab/MistakesPanel"
import { PhrasesTab } from "@/components/vocab/PhrasesTab"
import { ReviewSession, type AutoStart } from "@/components/vocab/ReviewSession"
import { VocabDictionary } from "@/components/vocab/VocabDictionary"
import { useLogActivity } from "@/hooks/useLogActivity"
import { useSessionTimer } from "@/hooks/useSessionTimer"
import { useVocab } from "@/hooks/useVocab"
import { useVocabQueue } from "@/hooks/useVocabQueue"
import {
  LIBRARY_SEARCH_PLACEHOLDER,
  LIBRARY_TYPE_LABELS,
  LIBRARY_TYPES,
  libraryHref,
  parseLibraryType,
  type LibraryType,
} from "@/lib/learning/library"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03,
    },
  },
} as const

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: "easeOut" },
  },
} as const

export default function VocabPage() {
  return (
    <Suspense fallback={null}>
      <VocabPageContent />
    </Suspense>
  )
}

// /vocab is the Learning Library: the one due queue (Memory Lab) leads, then
// one search box and filter chips — Words · Phrases · Grammar · Reading ·
// Mistakes. It replaces /phrasebook (with its Foundations and Reading modes)
// and /vocab?type=mistakes, which redirect here (2026-12-10). Each number
// appears once: the batch and backlog on the Memory Lab card, deck health in
// the library header.
function VocabPageContent() {
  const {
    dueToday,
    dueCount,
    error,
    loading,
    rateWord,
    words,
    addWord,
    generate,
    importList,
    updateWord,
    deleteWord,
  } = useVocab()
  const { logActivity } = useLogActivity("vocab")
  const queue = useVocabQueue(dueCount)
  useSessionTimer("vocab")
  const [query, setQuery] = useState("")
  const [addOpen, setAddOpen] = useState(false)
  // The chip comes from the URL: ?type=phrases, or the older ?tab=phrases the
  // daily_phrase mission step still links to.
  const router = useRouter()
  const searchParams = useSearchParams()
  const type = parseLibraryType(searchParams)
  // Catch-up lifts the daily cap for this visit only.
  const [catchUp, setCatchUp] = useState(() => searchParams.get("catchup") === "1")
  const sessionDueToday = catchUp ? dueToday : dueToday.slice(0, queue.todayCount)
  const sessionDueCount = catchUp ? dueCount : queue.todayCount
  // Set by a deck's "Review this deck" button; consumed by ReviewSession to
  // jump straight into a scoped Memory Lab session for that category.
  const [focusCategory, setFocusCategory] = useState<string | null>(null)
  // "/vocab?review=session" opens Memory Lab straight into the next due batch,
  // "?review=setup" into its session picker — how Today hands a learner
  // extra reps once the daily mission is finished. Read once into state so
  // closing the overlay doesn't immediately re-open it.
  const [autoStart, setAutoStart] = useState<AutoStart | null>(() => {
    const raw = searchParams.get("review")
    return raw === "session" || raw === "setup" ? raw : null
  })

  const topics = useMemo(
    () => Array.from(new Set(words.map((word) => word.category).filter(Boolean))).sort(),
    [words],
  )

  async function handleGenerate(category: string) {
    await generate(category)
    void logActivity()
    // The dialog's job is done — close it so the fresh deck is visible below.
    setAddOpen(false)
    toast.success("Deck ready", {
      description: `New “${category}” cards were added to your dictionary.`,
    })
  }

  async function handleImport(deckName: string, text: string) {
    const count = await importList(deckName, text)
    if (count > 0) {
      void logActivity()
    }
    return count
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="space-y-6 pb-10 sm:pb-16"
    >
      <motion.div variants={itemVariants} className="space-y-3">
        <WorkspaceTabs
          sectionId="learn"
          actions={
            <Button type="button" onClick={() => setAddOpen(true)}>
              <Plus aria-hidden="true" />
              Add words
            </Button>
          }
        />
        <p className="text-sm text-muted-foreground">
          Everything you collect — words, phrases, grammar, reading and mistakes — in one place.
        </p>
      </motion.div>

      {/* The one due queue leads the page; the full session opens in a focused overlay. */}
      <motion.div variants={itemVariants} className="space-y-6">
        <ReviewSession
          dueToday={sessionDueToday}
          dueCount={sessionDueCount}
          allWords={words}
          loading={loading}
          onRate={rateWord}
          focusCategory={focusCategory}
          onFocusHandled={() => setFocusCategory(null)}
          autoStart={autoStart}
          onAutoStartHandled={() => {
            setAutoStart(null)
            // Drop the param so a refresh or a Back-then-Forward doesn't
            // silently re-launch a session the learner already left.
            const url = new URL(window.location.href)
            url.searchParams.delete("review")
            window.history.replaceState(null, "", `${url.pathname}${url.search}`)
          }}
        />

        {queue.catchUpCount > 0 && !catchUp ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-sm text-muted-foreground">
              {queue.capReached
                ? "Today's reviews are done."
                : `Today: ${queue.todayCount} ${queue.todayCount === 1 ? "review" : "reviews"}.`}{" "}
              The rest of your due words can wait.
            </p>
            <Button type="button" variant="outline" onClick={() => setCatchUp(true)}>
              Catch up ({queue.catchUpCount.toLocaleString()})
            </Button>
          </div>
        ) : null}
        {catchUp ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-sm text-muted-foreground">
              Catching up: all {dueCount.toLocaleString()} due words are in the queue.
            </p>
            <Button type="button" variant="ghost" onClick={() => setCatchUp(false)}>
              Back to today
            </Button>
          </div>
        ) : null}

        {error ? <ErrorBanner>{error}</ErrorBanner> : null}
      </motion.div>

      {/* One search box and one row of filter chips. The chip is in the URL
          (?type=phrases), so links, refresh and Back keep it. */}
      <motion.div variants={itemVariants} className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1.5 transition-shadow focus-within:ring-3 focus-within:ring-ring/30">
            <Search
              aria-hidden="true"
              size={18}
              className="pointer-events-none ml-2 shrink-0 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={LIBRARY_SEARCH_PLACEHOLDER[type]}
              aria-label={`Search ${LIBRARY_TYPE_LABELS[type].toLowerCase()}`}
              className="h-11 min-w-0 flex-1 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"
            />
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="shrink-0 rounded-xl text-muted-foreground"
              >
                <X />
              </Button>
            ) : null}
          </div>
          <div role="group" aria-label="Show" className="-mx-1 overflow-x-auto px-1 pb-1">
            <ChipSelect
              className="gap-2"
              options={[...LIBRARY_TYPES]}
              value={type}
              getLabel={(option) => LIBRARY_TYPE_LABELS[option as LibraryType]}
              onChange={(next) => router.push(libraryHref(next as LibraryType), { scroll: false })}
            />
          </div>
        </div>

        {type === "words" ? (
          <div className="space-y-8">
            <VocabDictionary
              words={words}
              loading={loading}
              query={query}
              onUpdate={updateWord}
              onDelete={deleteWord}
              onAdd={addWord}
              onReviewDeck={setFocusCategory}
              onStartAdd={() => setAddOpen(true)}
              onClearSearch={() => setQuery("")}
            />
            <section aria-labelledby="courses-heading" className="space-y-4">
              <h2 id="courses-heading" className="text-xs font-medium text-muted-foreground">
                Courses
              </h2>
              <CoreKoreanPanel words={words} loading={loading} />
              <EssentialBooksPanel words={words} loading={loading} />
            </section>
          </div>
        ) : type === "phrases" ? (
          <div className="space-y-8">
            <PhrasebookHome query={query} />
            <section aria-labelledby="daily-phrases-heading" className="space-y-4">
              <h2 id="daily-phrases-heading" className="text-xs font-medium text-muted-foreground">
                Daily phrases
              </h2>
              <PhrasesTab query={query} />
            </section>
          </div>
        ) : type === "grammar" ? (
          <FoundationsHome query={query} />
        ) : type === "reading" ? (
          <ReadingHome query={query} />
        ) : (
          <MistakesPanel query={query} />
        )}
      </motion.div>

      <AddWordsDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        topics={topics}
        dueCount={dueCount}
        totalCount={words.length}
        existingTerms={words.map((word) => word.term)}
        onAdd={addWord}
        onUpdate={updateWord}
        onGenerate={handleGenerate}
        onImport={handleImport}
      />
    </motion.div>
  )
}
