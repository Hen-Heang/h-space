// SEC-01A, second layer: with AI_FEATURES_ENABLED unset, every provider call
// site refuses without one outbound request, even if it is reached directly
// (proxy.ts normally answers first). Synthetic key and inputs only.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { openaiFactory, generateText, requireUser, checkRateLimit } = vi.hoisted(() => ({
  openaiFactory: vi.fn((model: string) => ({ model })),
  generateText: vi.fn(),
  requireUser: vi.fn(),
  checkRateLimit: vi.fn(),
}))

vi.mock("@/lib/supabase", () => ({
  IS_SUPABASE_CONFIGURED: true,
  SUPABASE_CONFIGURATION_MESSAGE: "not configured",
  SUPABASE_KEY: "test-publishable-key",
  SUPABASE_URL: "https://supabase.test",
}))
vi.mock("@ai-sdk/openai", () => ({ openai: openaiFactory }))
vi.mock("ai", () => ({ generateText, generateObject: vi.fn(), Output: { object: vi.fn() } }))
vi.mock("@/lib/server/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/ai")>()),
  requireUser,
}))
vi.mock("@/lib/server/ai-limits", () => ({
  checkRateLimit,
  recordUsage: vi.fn(),
  RATE_LIMIT_BUCKETS: {},
}))

import { aiModel } from "@/lib/server/ai"
import { AiDisabledError } from "@/lib/server/ai-switch"
import { CoachServiceError } from "@/lib/server/korean-coach/errors"
import { generateKoreanTutorFeedback } from "@/lib/server/korean-coach/feedback"
import { generateKoreanSpeech } from "@/lib/server/korean-coach/speech"
import { transcribeKoreanAudio } from "@/lib/server/korean-coach/transcription"
import { POST as realtimeSession } from "@/app/api/ai/realtime/session/route"
import { POST as tts } from "@/app/api/ai/tts/route"
import { POST as notionCapture } from "@/app/api/integrations/notion/capture/route"

const fetchSpy = vi.fn()

beforeEach(() => {
  vi.stubEnv("AI_FEATURES_ENABLED", "")
  vi.stubEnv("NOTION_CAPTURE_ENABLED", "")
  // A key IS configured: the switch alone must stop the call.
  vi.stubEnv("OPENAI_API_KEY", "test-openai-key-not-real")
  vi.stubEnv("NOTION_API_KEY", "test-notion-key-not-real")
  vi.stubEnv("NOTION_CAPTURE_PARENT_PAGE_ID", "test-page")
  vi.stubEnv("KOREAN_COACH_MOCK_MODE", "")
  fetchSpy.mockReset()
  vi.stubGlobal("fetch", fetchSpy)
  openaiFactory.mockClear()
  generateText.mockReset()
  requireUser
    .mockReset()
    .mockResolvedValue({ user: { id: "00000000-0000-4000-8000-000000000001" }, db: {} })
  checkRateLimit.mockReset().mockResolvedValue({ allowed: true })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const post = (path: string, body: unknown) =>
  new Request(`https://h-space.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer synthetic" },
    body: JSON.stringify(body),
  })

async function expectCoach503(promise: Promise<unknown>) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(err).toBeInstanceOf(CoachServiceError)
  expect((err as CoachServiceError).safe.status).toBe(503)
  expect((err as CoachServiceError).safe.message).toBe("AI features are turned off.")
}

describe("SEC-01A: no provider call while AI is off", () => {
  it("aiModel() throws and never builds an OpenAI model", () => {
    expect(() => aiModel()).toThrow(AiDisabledError)
    expect(openaiFactory).not.toHaveBeenCalled()
  })

  it("aiModel() works once the switch is exactly true", () => {
    vi.stubEnv("AI_FEATURES_ENABLED", "true")
    expect(aiModel()).toBeTruthy()
    expect(openaiFactory).toHaveBeenCalledTimes(1)
  })

  it("Korean Coach speech refuses without a fetch", async () => {
    await expectCoach503(generateKoreanSpeech("안녕하세요", 1))
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("Korean Coach transcription refuses without a fetch", async () => {
    const file = new File([new Uint8Array([1, 2, 3])], "answer.webm", { type: "audio/webm" })
    await expectCoach503(transcribeKoreanAudio(file))
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("Korean Coach feedback refuses without a model call", async () => {
    await expectCoach503(
      generateKoreanTutorFeedback({
        scenarioId: "morning-greeting",
        transcript: "안녕하세요",
        tutorMessage: { korean: "안녕하세요", english: "Hello" },
        turn: 1,
      }),
    )
    expect(generateText).not.toHaveBeenCalled()
    expect(openaiFactory).not.toHaveBeenCalled()
  })

  it("Korean Coach mock mode still answers locally, with no provider call", async () => {
    vi.stubEnv("KOREAN_COACH_MOCK_MODE", "true")
    await expect(generateKoreanSpeech("안녕하세요", 1)).resolves.toMatchObject({ mode: "mock" })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("TTS route answers 503 ai_disabled without calling OpenAI", async () => {
    const res = await tts(post("/api/ai/tts", { text: "안녕하세요" }))
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ code: "ai_disabled" })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("Realtime session route answers 503 ai_disabled without minting a key", async () => {
    const res = await realtimeSession(post("/api/ai/realtime/session", {}))
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ code: "ai_disabled" })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("Notion capture answers 503 before the session lookup and never calls Notion", async () => {
    const res = await notionCapture(post("/api/integrations/notion/capture", { content: "note" }))
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ code: "notion_capture_disabled" })
    expect(requireUser).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
