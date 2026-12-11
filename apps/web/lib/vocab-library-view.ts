import type { MasteryFilter, SortOrder } from "@/lib/vocab-review"

export type VocabViewMode = "list" | "grid"
export type BookFilter = "all" | "beginner-book" | "intermediate-book" | "core-300"
export type LevelFilter = "all" | "beginner" | "intermediate"
export type PriorityFilter = "all" | "p1" | "p2"
export type PosFilter = "all" | "verb" | "noun" | "adjective" | "adverb" | "other"

/** The Library word list's filters, sort and layout, as one remembered value. */
export type LibraryView = {
  mastery: MasteryFilter
  book: BookFilter
  level: LevelFilter
  priority: PriorityFilter
  pos: PosFilter
  sort: SortOrder
  view: VocabViewMode
}

export const DEFAULT_LIBRARY_VIEW: LibraryView = {
  mastery: "all",
  book: "all",
  level: "all",
  priority: "all",
  pos: "all",
  sort: "alpha",
  view: "list",
}

const ALLOWED: { [K in keyof LibraryView]: readonly LibraryView[K][] } = {
  mastery: ["all", "weak", "learning", "mastered"],
  book: ["all", "beginner-book", "intermediate-book", "core-300"],
  level: ["all", "beginner", "intermediate"],
  priority: ["all", "p1", "p2"],
  pos: ["all", "verb", "noun", "adjective", "adverb", "other"],
  sort: ["alpha", "mastery-asc", "mastery-desc", "due"],
  view: ["list", "grid"],
}

/**
 * Reads a stored Library view. Storage is untrusted (an old version, another
 * tab, hand edits), so each field falls back to its default unless it is one
 * of the known values.
 */
export function parseLibraryView(raw: string | null): LibraryView {
  if (!raw) return DEFAULT_LIBRARY_VIEW
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return DEFAULT_LIBRARY_VIEW
  }
  if (!parsed || typeof parsed !== "object") return DEFAULT_LIBRARY_VIEW
  const record = parsed as Record<string, unknown>
  const pick = <K extends keyof LibraryView>(key: K): LibraryView[K] => {
    const value = record[key]
    return (ALLOWED[key] as readonly unknown[]).includes(value)
      ? (value as LibraryView[K])
      : DEFAULT_LIBRARY_VIEW[key]
  }
  return {
    mastery: pick("mastery"),
    book: pick("book"),
    level: pick("level"),
    priority: pick("priority"),
    pos: pick("pos"),
    sort: pick("sort"),
    view: pick("view"),
  }
}

/** How many of the filters behind the Filters button are set (for its badge). */
export function countPanelFilters(view: LibraryView): number {
  return (["book", "level", "priority", "pos"] as const).filter(
    (key) => view[key] !== DEFAULT_LIBRARY_VIEW[key],
  ).length
}
