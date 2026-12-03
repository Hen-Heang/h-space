import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AI_DISABLED_CODE,
  AiDisabledError,
  aiDisabledResponse,
  assertAiEnabled,
  isAiEnabled,
  isNotionCaptureEnabled,
} from "./ai-switch"

afterEach(() => vi.unstubAllEnvs())

describe("SEC-01A switches", () => {
  it.each([undefined, "", "TRUE", "True", " true", "true ", "1", "yes", "on", "false"])(
    "AI stays off for %j",
    (value) => {
      if (value === undefined) vi.stubEnv("AI_FEATURES_ENABLED", undefined)
      else vi.stubEnv("AI_FEATURES_ENABLED", value)
      expect(isAiEnabled()).toBe(false)
      expect(() => assertAiEnabled()).toThrow(AiDisabledError)
    },
  )

  it('turns AI on only for exactly "true"', () => {
    vi.stubEnv("AI_FEATURES_ENABLED", "true")
    expect(isAiEnabled()).toBe(true)
    expect(() => assertAiEnabled()).not.toThrow()
  })

  it.each([undefined, "", "TRUE", "1", "yes"])("Notion capture stays off for %j", (value) => {
    vi.stubEnv("NOTION_CAPTURE_ENABLED", value as string | undefined)
    expect(isNotionCaptureEnabled()).toBe(false)
  })

  it('turns Notion capture on only for exactly "true", independently of AI', () => {
    vi.stubEnv("NOTION_CAPTURE_ENABLED", "true")
    vi.stubEnv("AI_FEATURES_ENABLED", "")
    expect(isNotionCaptureEnabled()).toBe(true)
    expect(isAiEnabled()).toBe(false)
  })

  it("answers 503 with a stable code and no caching", async () => {
    const res = aiDisabledResponse()
    expect(res.status).toBe(503)
    expect(res.headers.get("cache-control")).toBe("no-store")
    expect(await res.json()).toEqual({
      error: "AI features are turned off.",
      code: AI_DISABLED_CODE,
    })
  })
})
