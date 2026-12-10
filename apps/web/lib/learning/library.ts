// The Learning Library (`/vocab`): one page for everything you collect and
// review — words, phrases, grammar lessons, reading units and saved mistakes —
// behind one search box and a row of filter chips. The chip lives in the URL
// (`?type=phrases`) so links, refresh and the back button keep it.

export const LIBRARY_TYPES = ["words", "phrases", "grammar", "reading", "mistakes"] as const

export type LibraryType = (typeof LIBRARY_TYPES)[number]

export const LIBRARY_TYPE_LABELS: Record<LibraryType, string> = {
  words: "Words",
  phrases: "Phrases",
  grammar: "Grammar",
  reading: "Reading",
  mistakes: "Mistakes",
}

type Params = URLSearchParams | { get(key: string): string | null }

/**
 * The chip a URL asks for. `?type=` wins; the older `?tab=phrases` /
 * `?tab=courses` deep links (daily-phrase mission steps, old bookmarks) still
 * land on the right chip — Courses now sit inside Words. Anything else is Words.
 */
export function parseLibraryType(params: Params): LibraryType {
  const type = params.get("type")
  if (type && (LIBRARY_TYPES as readonly string[]).includes(type)) return type as LibraryType
  if (params.get("tab") === "phrases") return "phrases"
  return "words"
}

/** The URL for a chip: Words is the bare page, the rest keep `?type=`. */
export function libraryHref(type: LibraryType): string {
  return type === "words" ? "/vocab" : `/vocab?type=${type}`
}

/** Case-insensitive "does any of these fields contain the query". Empty query matches all. */
export function matchesLibraryQuery(
  query: string,
  fields: Array<string | null | undefined>,
): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return fields.some((field) => field != null && field.toLowerCase().includes(needle))
}

/** Placeholder text for the one search box, per chip. */
export const LIBRARY_SEARCH_PLACEHOLDER: Record<LibraryType, string> = {
  words: "Search Korean, English, deck, or tag…",
  phrases: "Search questions, answers, vocabulary…",
  grammar: "Search lessons…",
  reading: "Search reading units…",
  mistakes: "Search saved mistakes…",
}
