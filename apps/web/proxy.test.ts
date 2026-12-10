import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server"
import { NextRequest } from "next/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { config, proxy } from "./proxy"

afterEach(() => vi.unstubAllEnvs())

const req = (path: string) => new NextRequest(`https://h-space.test${path}`, { method: "POST" })
const passedThrough = (res: Response) => res.headers.get("x-middleware-next") === "1"

const AI_PATHS = [
  "/api/ai",
  "/api/ai/chat/stream",
  "/api/ai/tts",
  "/api/ai/realtime/session",
  "/api/ai/korean/transcribe",
  "/api/ai/goals/coach",
  "/api/ai/some/future/route",
]
const NOTION_PATHS = ["/api/integrations/notion/capture", "/api/integrations/notion"]
const OTHER_PATHS = ["/api/finance/transactions", "/api/vault/items", "/mcp", "/api/aix"]

describe("SEC-01A proxy matcher", () => {
  it.each([...AI_PATHS, ...NOTION_PATHS])("runs for %s", (path) => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(true)
  })

  it.each(OTHER_PATHS)("never runs for %s", (path) => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(false)
  })

  it("runs for pages, to set the CSP nonce, but not for prefetches", () => {
    expect(unstable_doesMiddlewareMatch({ config, url: "/dashboard" })).toBe(true)
    expect(
      unstable_doesMiddlewareMatch({
        config,
        url: "/dashboard",
        headers: { "next-router-prefetch": "1" },
      }),
    ).toBe(false)
  })
})

describe("SEC-01A proxy with the switches off (default)", () => {
  it.each(AI_PATHS)("refuses %s with 503 ai_disabled", async (path) => {
    const res = proxy(req(path))
    expect(res.status).toBe(503)
    expect(passedThrough(res)).toBe(false)
    expect(await res.json()).toEqual({ error: "AI features are turned off.", code: "ai_disabled" })
  })

  it.each(NOTION_PATHS)("refuses %s with 503 notion_capture_disabled", async (path) => {
    const res = proxy(req(path))
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({
      error: "Notion capture is turned off.",
      code: "notion_capture_disabled",
    })
  })

  it("a misspelled value is still off", () => {
    vi.stubEnv("AI_FEATURES_ENABLED", "TRUE")
    expect(proxy(req("/api/ai/tts")).status).toBe(503)
  })

  it.each(OTHER_PATHS)("lets %s through even if reached", (path) => {
    expect(passedThrough(proxy(req(path)))).toBe(true)
  })
})

describe("SEC-01A proxy with the switches on", () => {
  it("passes AI routes through when AI is on, Notion stays off", () => {
    vi.stubEnv("AI_FEATURES_ENABLED", "true")
    expect(passedThrough(proxy(req("/api/ai/tts")))).toBe(true)
    expect(proxy(req("/api/integrations/notion/capture")).status).toBe(503)
  })

  it("passes Notion through when Notion is on, AI stays off", () => {
    vi.stubEnv("NOTION_CAPTURE_ENABLED", "true")
    expect(passedThrough(proxy(req("/api/integrations/notion/capture")))).toBe(true)
    expect(proxy(req("/api/ai/tts")).status).toBe(503)
  })
})

describe("CSP nonce for pages", () => {
  const page = () => proxy(new NextRequest("https://h-space.test/login"))

  it("sets a per-request nonce CSP without unsafe-inline scripts", () => {
    const csp = page().headers.get("content-security-policy") ?? ""
    const scripts = csp.split("; ").find((d) => d.startsWith("script-src ")) ?? ""
    expect(scripts).toMatch(/'nonce-[A-Za-z0-9+/=]+'/)
    expect(scripts).not.toContain("'unsafe-inline'")
    expect(csp).toContain("https://api.openai.com")
  })

  it("uses a fresh nonce each request", () => {
    const get = () => page().headers.get("content-security-policy")
    expect(get()).not.toBe(get())
  })
})
