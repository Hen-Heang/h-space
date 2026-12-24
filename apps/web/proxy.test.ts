import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server"
import { NextRequest } from "next/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SUPABASE_STORAGE_KEY } from "@/lib/supabase-config"
import { config, proxy } from "./proxy"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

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

  it("runs for pages, prefetches included, so the auth guard can't be skipped", () => {
    expect(unstable_doesMiddlewareMatch({ config, url: "/dashboard" })).toBe(true)
    expect(
      unstable_doesMiddlewareMatch({
        config,
        url: "/dashboard",
        headers: { "next-router-prefetch": "1" },
      }),
    ).toBe(true)
  })
})

describe("SEC-01A proxy with the switches off (default)", () => {
  it.each(AI_PATHS)("refuses %s with 503 ai_disabled", async (path) => {
    const res = await proxy(req(path))
    expect(res.status).toBe(503)
    expect(passedThrough(res)).toBe(false)
    expect(await res.json()).toEqual({ error: "AI features are turned off.", code: "ai_disabled" })
  })

  it.each(NOTION_PATHS)("refuses %s with 503 notion_capture_disabled", async (path) => {
    const res = await proxy(req(path))
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({
      error: "Notion capture is turned off.",
      code: "notion_capture_disabled",
    })
  })

  it("a misspelled value is still off", async () => {
    vi.stubEnv("AI_FEATURES_ENABLED", "TRUE")
    expect((await proxy(req("/api/ai/tts"))).status).toBe(503)
  })

  it.each(OTHER_PATHS)("lets %s through even if reached", async (path) => {
    expect(passedThrough(await proxy(req(path)))).toBe(true)
  })
})

describe("SEC-01A proxy with the switches on", () => {
  it("passes AI routes through when AI is on, Notion stays off", async () => {
    vi.stubEnv("AI_FEATURES_ENABLED", "true")
    expect(passedThrough(await proxy(req("/api/ai/tts")))).toBe(true)
    expect((await proxy(req("/api/integrations/notion/capture"))).status).toBe(503)
  })

  it("passes Notion through when Notion is on, AI stays off", async () => {
    vi.stubEnv("NOTION_CAPTURE_ENABLED", "true")
    expect(passedThrough(await proxy(req("/api/integrations/notion/capture")))).toBe(true)
    expect((await proxy(req("/api/ai/tts"))).status).toBe(503)
  })
})

describe("auth guard", () => {
  const get = (path: string) => new NextRequest(`https://h-space.test${path}`)

  it.each([
    "/",
    "/login",
    "/register",
    "/auth/callback",
    "/terms",
    "/privacy",
    "/mcp",
    "/api/finance/x",
    "/nope",
  ])("never redirects public route %s", async (path) => {
    expect(passedThrough(await proxy(get(path)))).toBe(true)
  })

  it("runs for pages and AI routes, not static assets or other api routes", () => {
    for (const url of ["/home", "/", "/login", "/notes/abc", "/api/ai/tts"])
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true)
    for (const url of [
      "/_next/static/x.js",
      "/robots.txt",
      "/favicon.ico",
      "/api/finance/transactions",
      "/api/vault/items",
      "/mcp",
    ])
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false)
  })

  it("passes protected routes through when Supabase is not configured (client guard decides)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "")
    expect(passedThrough(await proxy(get("/home")))).toBe(true)
  })

  it("redirects a signed-out visitor on a protected route to /login with next", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.test")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    const res = await proxy(get("/notes/abc?x=1"))
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe(
      "https://h-space.test/login?next=%2Fnotes%2Fabc%3Fx%3D1",
    )
    expect((await proxy(get("/home"))).headers.get("location")).toBe("https://h-space.test/login")
  })
})

describe("the landing page and Home", () => {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url")

  /** Opens a page with a made-up session. `answer` is what Supabase Auth says about it. */
  async function openSignedIn(path: string, answer: () => Response | Promise<never>) {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.test")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => answer()),
    )
    const user = { id: "11111111-1111-4111-8111-111111111111", aud: "authenticated" }
    const expires = Math.floor(Date.now() / 1000) + 3600
    const claims = { sub: user.id, aud: user.aud, exp: expires }
    const session = {
      access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.c2lnbmF0dXJl`,
      refresh_token: "made-up",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: expires,
      user,
    }
    return proxy(
      new NextRequest(`https://h-space.test${path}`, {
        headers: { cookie: `${SUPABASE_STORAGE_KEY}=base64-${encode(session)}` },
      }),
    )
  }
  const accepted = () => Response.json({ id: "11111111-1111-4111-8111-111111111111" })

  it("sends a signed-in visitor from the landing page to Home before any page is sent", async () => {
    const res = await openSignedIn("/", accepted)
    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("https://h-space.test/home")
  })

  it("lets the same visitor open Home, so the two can't send each other around", async () => {
    expect(passedThrough(await openSignedIn("/home", accepted))).toBe(true)
  })

  it.each([
    ["is refused", () => Response.json({ error_code: "bad_jwt" }, { status: 401 })],
    ["can't be checked", () => Promise.reject(new Error("Synthetic failure"))],
  ])("shows the landing page when the session %s", async (_when, answer) => {
    expect(passedThrough(await openSignedIn("/", answer))).toBe(true)
  })

  it("shows it to visitors without a session, without asking Supabase", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.test")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    const ask = vi.fn()
    vi.stubGlobal("fetch", ask)
    expect(passedThrough(await proxy(new NextRequest("https://h-space.test/")))).toBe(true)
    expect(ask).not.toHaveBeenCalled()
  })
})

describe("CSP nonce for pages", () => {
  const page = () => proxy(new NextRequest("https://h-space.test/login"))

  it("sets a per-request nonce CSP without unsafe-inline scripts", async () => {
    const csp = (await page()).headers.get("content-security-policy") ?? ""
    const scripts = csp.split("; ").find((d) => d.startsWith("script-src ")) ?? ""
    expect(scripts).toMatch(/'nonce-[A-Za-z0-9+/=]+'/)
    expect(scripts).not.toContain("'unsafe-inline'")
    expect(csp).toContain("https://api.openai.com")
  })

  it("uses a fresh nonce each request", async () => {
    const get = async () => (await page()).headers.get("content-security-policy")
    expect(await get()).not.toBe(await get())
  })

  it("does not send a page CSP on the signed-out redirect, but does on a public page", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.test")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    const redirect = await proxy(new NextRequest("https://h-space.test/home"))
    expect(redirect.status).toBe(307)
    const login = await page()
    expect(passedThrough(login)).toBe(true)
    expect(login.headers.get("content-security-policy")).toContain("'nonce-")
  })
})
