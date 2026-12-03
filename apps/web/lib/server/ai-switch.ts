// SEC-01A: server-side switches for API-powered AI and Notion capture.
//
// Owner decision MIN-04 (2026-11-27): disable all API-powered AI - no model
// keys, no paid inference. Notion capture is outside the selected scope.
// Both stay OFF unless the server environment says exactly "true", so a
// missing, empty or misspelled value can never turn paid calls or writes to
// the owner's Notion page back on. Nothing in the browser can change them.
//
// Enforced twice: proxy.ts refuses /api/ai/* and the Notion route before any
// route code runs, and every provider call site (aiModel() and the direct
// OpenAI fetches) checks again, so code outside those paths can't call a
// model either. Re-enabling AI is a separate decision: it should sit behind
// the shared server guard (SEC-02) with a rate limiter that fails closed.

export const AI_DISABLED_CODE = "ai_disabled"
export const AI_DISABLED_MESSAGE = "AI features are turned off."
export const NOTION_CAPTURE_DISABLED_MESSAGE = "Notion capture is turned off."

function exactlyTrue(value: string | undefined): boolean {
  return value === "true"
}

export function isAiEnabled(): boolean {
  return exactlyTrue(process.env.AI_FEATURES_ENABLED)
}

export function isNotionCaptureEnabled(): boolean {
  return exactlyTrue(process.env.NOTION_CAPTURE_ENABLED)
}

export const NOTION_CAPTURE_DISABLED_CODE = "notion_capture_disabled"

export function aiDisabledResponse(
  message: string = AI_DISABLED_MESSAGE,
  code: string = AI_DISABLED_CODE,
): Response {
  return Response.json(
    { error: message, code },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  )
}

/** Thrown by a provider call site reached while AI is off (defence in depth). */
export class AiDisabledError extends Error {
  readonly status = 503
  readonly code = AI_DISABLED_CODE

  constructor() {
    super(AI_DISABLED_MESSAGE)
    this.name = "AiDisabledError"
  }
}

export function assertAiEnabled(): void {
  if (!isAiEnabled()) throw new AiDisabledError()
}
