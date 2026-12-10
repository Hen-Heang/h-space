import { describe, expect, it } from "vitest"

import {
  isKoreanStats,
  parseProgressTab,
  parseRecoveryInsightSection,
  parseReflectTemplate,
  progressHref,
  recoveryInsightsHref,
  recoveryScreenFor,
  reflectHref,
} from "./views"

const params = (query: string) => new URLSearchParams(query)

describe("Growth views in the URL", () => {
  it("reads the Progress tab, defaulting to Stats", () => {
    expect(parseProgressTab(params(""))).toBe("stats")
    expect(parseProgressTab(params("tab=timeline"))).toBe("timeline")
    expect(parseProgressTab(params("tab=nope"))).toBe("stats")
    expect(isKoreanStats(params("part=korean"))).toBe(true)
    expect(isKoreanStats(params("tab=timeline&part=korean"))).toBe(false)
  })

  it("builds Progress links that round-trip", () => {
    expect(progressHref("stats")).toBe("/progress")
    expect(progressHref("stats", "korean")).toBe("/progress?part=korean")
    expect(progressHref("achievements")).toBe("/progress?tab=achievements")
    for (const tab of ["stats", "achievements", "timeline"] as const) {
      const query = progressHref(tab).split("?")[1] ?? ""
      expect(parseProgressTab(params(query))).toBe(tab)
    }
  })

  it("reads and builds Reflect templates", () => {
    expect(parseReflectTemplate(params(""))).toBe("journal")
    expect(parseReflectTemplate(params("template=weekly"))).toBe("weekly")
    expect(reflectHref("journal")).toBe("/growth/journal")
    expect(reflectHref("evening")).toBe("/growth/journal?template=evening")
  })

  it("reads and builds Recovery Insights sections", () => {
    expect(parseRecoveryInsightSection(params(""))).toBe("patterns")
    expect(parseRecoveryInsightSection(params("section=history"))).toBe("history")
    expect(recoveryInsightsHref("patterns")).toBe("/growth/recovery/insights")
    expect(recoveryInsightsHref("debrief")).toBe("/growth/recovery/insights?section=debrief")
  })

  it("maps every Recovery route to one of its three screens", () => {
    expect(recoveryScreenFor("/growth/recovery")).toBe("/growth/recovery")
    expect(recoveryScreenFor("/growth/recovery/plan")).toBe("/growth/recovery/plan")
    expect(recoveryScreenFor("/growth/recovery/insights")).toBe("/growth/recovery/insights")
    expect(recoveryScreenFor("/growth/recovery/abc-123")).toBe("/growth/recovery")
  })
})
