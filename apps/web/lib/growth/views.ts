// Growth workspace views kept in the URL (2026-12-10 merge), so links,
// refresh and the back button keep them:
// - Progress (`/progress?tab=`): Stats · Achievements · Timeline. Stats also
//   holds the Korean correction history (`&part=korean`, the old /history).
// - Reflect (`/growth/journal?template=`): the daily journal plus the
//   Morning, Evening and Weekly reviews (the old /review/* pages).
// - Recovery Insights (`/growth/recovery/insights?section=`): patterns, the
//   log, check-in history, the weekly review and the debrief after a hard
//   moment.

type Params = { get(key: string): string | null }

function pick<T extends string>(values: readonly T[], value: string | null, fallback: T): T {
  return value && (values as readonly string[]).includes(value) ? (value as T) : fallback
}

/** Same width on every Growth page (habits, reflect, recovery, progress). */
export const GROWTH_PAGE_WIDTH = "mx-auto w-full max-w-3xl"

// ── Progress ────────────────────────────────────────────────────────────────

export const PROGRESS_TABS = ["stats", "achievements", "timeline"] as const
export type ProgressTab = (typeof PROGRESS_TABS)[number]

export const PROGRESS_TAB_LABELS: Record<ProgressTab, string> = {
  stats: "Stats",
  achievements: "Achievements",
  timeline: "Timeline",
}

export function parseProgressTab(params: Params): ProgressTab {
  return pick(PROGRESS_TABS, params.get("tab"), "stats")
}

/** Stats shows its Korean part (the old /history) with `part=korean`. */
export function isKoreanStats(params: Params): boolean {
  return parseProgressTab(params) === "stats" && params.get("part") === "korean"
}

export function progressHref(tab: ProgressTab, part?: "korean"): string {
  if (tab === "stats") return part ? "/progress?part=korean" : "/progress"
  return `/progress?tab=${tab}`
}

// ── Reflect ─────────────────────────────────────────────────────────────────

export const REFLECT_TEMPLATES = ["journal", "morning", "evening", "weekly"] as const
export type ReflectTemplate = (typeof REFLECT_TEMPLATES)[number]

export const REFLECT_TEMPLATE_LABELS: Record<ReflectTemplate, string> = {
  journal: "Journal",
  morning: "Morning",
  evening: "Evening",
  weekly: "Weekly",
}

export function parseReflectTemplate(params: Params): ReflectTemplate {
  return pick(REFLECT_TEMPLATES, params.get("template"), "journal")
}

export function reflectHref(template: ReflectTemplate): string {
  return template === "journal" ? "/growth/journal" : `/growth/journal?template=${template}`
}

// ── Recovery ────────────────────────────────────────────────────────────────

/** Shown only while it is the current section (it follows a logged slip). */
export const HIDDEN_INSIGHT_SECTIONS: ReadonlySet<RecoveryInsightSection> = new Set(["debrief"])

/** The three Recovery screens. Settings opens as a sheet over any of them. */
export const RECOVERY_SCREENS = [
  { href: "/growth/recovery", label: "Today" },
  { href: "/growth/recovery/plan", label: "Plan" },
  { href: "/growth/recovery/insights", label: "Insights" },
] as const

export const RECOVERY_INSIGHT_SECTIONS = [
  "patterns",
  "log",
  "history",
  "review",
  "debrief",
] as const
export type RecoveryInsightSection = (typeof RECOVERY_INSIGHT_SECTIONS)[number]

export const RECOVERY_INSIGHT_LABELS: Record<RecoveryInsightSection, string> = {
  patterns: "Patterns",
  log: "Log a moment",
  history: "History",
  review: "Weekly review",
  debrief: "Debrief",
}

export function parseRecoveryInsightSection(params: Params): RecoveryInsightSection {
  return pick(RECOVERY_INSIGHT_SECTIONS, params.get("section"), "patterns")
}

export function recoveryInsightsHref(section: RecoveryInsightSection): string {
  return section === "patterns"
    ? "/growth/recovery/insights"
    : `/growth/recovery/insights?section=${section}`
}

/** Pathnames that belong to one Recovery screen (for the current-tab mark). */
export function recoveryScreenFor(pathname: string): string {
  if (pathname.startsWith("/growth/recovery/plan")) return "/growth/recovery/plan"
  if (pathname.startsWith("/growth/recovery/insights")) return "/growth/recovery/insights"
  return "/growth/recovery"
}
