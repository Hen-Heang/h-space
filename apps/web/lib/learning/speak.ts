// Learning › Speak (`/korean-coach`): Korean Coach, listening, scenarios and
// exam prep on one page, one section at a time. The section lives in the URL
// (`?section=listening`) so links, refresh and the back button keep it.

export const SPEAK_SECTIONS = ["coach", "listening", "scenarios", "exam"] as const

export type SpeakSection = (typeof SPEAK_SECTIONS)[number]

export const SPEAK_SECTION_LABELS: Record<SpeakSection, string> = {
  coach: "Coach",
  listening: "Listening",
  scenarios: "Scenarios",
  exam: "Exam Prep",
}

/**
 * Sections that only work with API-powered AI (SEC-01A). While AI is off the
 * Speak tab is hidden and these sections aren't offered; Exam Prep (mock
 * interview drills, the script) keeps working.
 */
export const AI_ONLY_SPEAK_SECTIONS: ReadonlySet<SpeakSection> = new Set([
  "coach",
  "listening",
  "scenarios",
])

type Params = { get(key: string): string | null }

export function parseSpeakSection(params: Params): SpeakSection {
  const section = params.get("section")
  return section && (SPEAK_SECTIONS as readonly string[]).includes(section)
    ? (section as SpeakSection)
    : "coach"
}

/** The URL for a section: Coach is the bare page, the rest keep `?section=`. */
export function speakHref(section: SpeakSection): string {
  return section === "coach" ? "/korean-coach" : `/korean-coach?section=${section}`
}

/** The Listening section has two parts: AI lessons (default) and the sentence drill. */
export function isListeningDrill(params: Params): boolean {
  return params.get("part") === "drill"
}
