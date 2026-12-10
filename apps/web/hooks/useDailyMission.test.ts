import { describe, expect, it } from "vitest"

import type { DailyMission, MissionItem } from "@/lib/api"

import { withoutAiOnlySteps } from "./useDailyMission"

const item = (id: string, type: MissionItem["type"]) => ({ id, type }) as MissionItem
const mission = {
  id: "m",
  items: [item("1", "vocab_review"), item("2", "work_message"), item("3", "scenario")],
} as DailyMission

describe("withoutAiOnlySteps", () => {
  it("drops saved AI-only steps while AI is off", () => {
    expect(withoutAiOnlySteps(mission, false).items.map((i) => i.id)).toEqual(["1"])
  })
  it("leaves the mission alone while AI is on", () => {
    expect(withoutAiOnlySteps(mission, true)).toBe(mission)
  })
})
