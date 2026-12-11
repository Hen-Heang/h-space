import { isDue } from "./srs"
import type { VocabItem } from "./types"

/** Cards per review batch — getDueWords' limit and Memory Lab's batch size. */
export const REVIEW_BATCH_SIZE = 20

export function shuffle<T>(arr: T[]): T[] {
  const result = [...arr]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function normalizeAnswer(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,!?~…·。、'’"“”()[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Lenient comparison for typed recall answers: Unicode-normalized,
 * case/whitespace/punctuation-insensitive. A term like "출시(하다)" accepts
 * both "출시하다" and "출시". A term listing alternatives with "/" (e.g.
 * "구매하다 / 구입하다 / 사다") accepts any single alternative, not just the
 * full joined string.
 */
export function isCorrectTerm(input: string, term: string): boolean {
  const answer = normalizeAnswer(input)
  if (!answer) return false
  const variants = new Set<string>()
  for (const part of [term, ...term.split("/")]) {
    variants.add(normalizeAnswer(part))
    variants.add(normalizeAnswer(part.replace(/\([^)]*\)/g, "")))
  }
  return variants.has(answer)
}

// All-time best correct-streak in vocab tests (Quiz/Recall) — see
// lib/vocab-best-streak-store.ts for the backend-backed store.

export type MasteryFilter = "all" | "weak" | "learning" | "mastered"

export function matchesMastery(mastery: number, filter: MasteryFilter): boolean {
  switch (filter) {
    case "weak":
      return mastery < 50
    case "learning":
      return mastery >= 50 && mastery < 80
    case "mastered":
      return mastery >= 80
    default:
      return true
  }
}

export function filterVocab(words: VocabItem[], query: string, filter: MasteryFilter): VocabItem[] {
  const q = query.trim().toLowerCase()
  return words.filter((word) => {
    if (!matchesMastery(word.mastery, filter)) return false
    if (!q) return true
    return [word.term, word.meaning, word.pronunciation ?? "", word.category, ...word.tags].some(
      (field) => field.toLowerCase().includes(q),
    )
  })
}

export type SortOrder = "alpha" | "mastery-asc" | "mastery-desc" | "due"

/**
 * Returns a new array sorted by the chosen order. Ties fall back to the term
 * so the result is stable regardless of the input order.
 */
export function sortVocab(words: VocabItem[], order: SortOrder): VocabItem[] {
  const byTerm = (a: VocabItem, b: VocabItem) => a.term.localeCompare(b.term, "ko")
  return [...words].sort((a, b) => {
    switch (order) {
      case "mastery-asc":
        return a.mastery - b.mastery || byTerm(a, b)
      case "mastery-desc":
        return b.mastery - a.mastery || byTerm(a, b)
      case "due":
        return a.nextReview.localeCompare(b.nextReview) || byTerm(a, b)
      default:
        return byTerm(a, b)
    }
  })
}

export type VocabStats = {
  total: number
  /** Cards whose next_review has passed — the same quantity vocabApi.getDueCount returns. */
  due: number
  weak: number
  learning: number
  mastered: number
  averageMastery: number
}

/**
 * The single aggregation behind every vocabulary number the app renders — the
 * /vocab hero stats, the Deck health panel, and each deck row. Pass the whole
 * collection for collection-wide figures or one deck's items for that deck's;
 * no surface should reduce over `words` itself, or the page ends up quoting
 * several different answers to the same question.
 *
 * The buckets partition the full 0-100 range (weak < 50 <= learning < 80 <=
 * mastered), so `weak + learning + mastered === total` always — see
 * `matchesMastery` above, which uses the same edges for the filter chips.
 *
 * `due` is the client-side twin of `vocabApi.getDueCount()`: same predicate
 * (`isDue`, which getDueWords mirrors as a server-side `.lte`), evaluated
 * against `now` instead of the server's clock. They agree on the same data;
 * they can differ by the cards that came due in the seconds between the two
 * reads. Pass a fixed `now` when several surfaces must show the same instant.
 */
export function computeVocabStats(words: VocabItem[], now: Date = new Date()): VocabStats {
  const stats = words.reduce(
    (acc, word) => {
      acc.sum += word.mastery
      if (word.mastery >= 80) acc.mastered += 1
      else if (word.mastery >= 50) acc.learning += 1
      else acc.weak += 1
      if (isDue(word.nextReview, now)) acc.due += 1
      return acc
    },
    { sum: 0, due: 0, weak: 0, learning: 0, mastered: 0 },
  )

  return {
    total: words.length,
    due: stats.due,
    weak: stats.weak,
    learning: stats.learning,
    mastered: stats.mastered,
    averageMastery: words.length ? Math.round(stats.sum / words.length) : 0,
  }
}

/**
 * The next due batch from `words` (for example one deck's cards): due cards
 * only, most overdue first, at most `limit`. The client-side twin of
 * `vocabApi.getDueWords`, for a scope the server batch doesn't cover — that
 * batch is the 20 most overdue cards across *all* decks, so a deck's due cards
 * may not be in it at all.
 */
export function pickDueBatch(
  words: VocabItem[],
  now: Date,
  limit: number = REVIEW_BATCH_SIZE,
): VocabItem[] {
  return words
    .filter((word) => isDue(word.nextReview, now))
    .sort((a, b) => (a.nextReview < b.nextReview ? -1 : a.nextReview > b.nextReview ? 1 : 0))
    .slice(0, limit)
}

/**
 * A practice batch for when nothing is due: the weakest words first (random
 * order among equally weak ones, so repeated practice varies), at most
 * `limit`. Practicing the whole collection at once would also reschedule
 * every card it touches, so it stays one batch like a due review.
 */
export function pickPracticeBatch(
  words: VocabItem[],
  limit: number = REVIEW_BATCH_SIZE,
): VocabItem[] {
  return shuffle(words)
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, limit)
}
