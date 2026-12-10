import { describe, expect, it } from "vitest"
import { classifyFrequency, estimateYearlyCost } from "./subscription-frequency"

describe("classifyFrequency", () => {
  it("accepts regular monthly payments", () => {
    expect(
      classifyFrequency(
        ["2026-11-05", "2026-10-05", "2026-09-05", "2026-08-05"],
        [10000, 10000, 10000, 10000],
      ),
    ).toBe("monthly")
  })
  it("accepts jittery monthly payments", () => {
    expect(
      classifyFrequency(
        ["2026-11-07", "2026-10-04", "2026-09-04", "2026-08-02"],
        [10000, 10500, 9800, 10000],
      ),
    ).toBe("monthly")
  })
  it("rejects two payments", () => {
    expect(classifyFrequency(["2026-11-05", "2026-10-05"], [10000, 10000])).toBe("irregular")
  })
  it("rejects varying amounts", () => {
    expect(
      classifyFrequency(["2026-11-05", "2026-10-05", "2026-09-05"], [10000, 25000, 4000]),
    ).toBe("irregular")
  })
  it("rejects uneven gaps", () => {
    expect(
      classifyFrequency(["2026-11-05", "2026-10-25", "2026-09-05"], [10000, 10000, 10000]),
    ).toBe("irregular")
  })
  it("detects weekly", () => {
    expect(
      classifyFrequency(
        ["2026-11-22", "2026-11-15", "2026-11-08", "2026-11-01"],
        [5000, 5000, 5000, 5000],
      ),
    ).toBe("weekly")
  })
  it("detects yearly", () => {
    expect(
      classifyFrequency(["2026-03-10", "2025-03-12", "2024-03-09"], [99000, 99000, 99000]),
    ).toBe("yearly")
  })
})

describe("estimateYearlyCost", () => {
  it("is zero for irregular", () => {
    expect(estimateYearlyCost("irregular", 10000)).toBe(0)
    expect(estimateYearlyCost("monthly", 10000)).toBe(120000)
    expect(estimateYearlyCost("weekly", 1000)).toBe(52000)
    expect(estimateYearlyCost("yearly", 99000)).toBe(99000)
  })
})
