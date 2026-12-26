import type { Page } from "@playwright/test"

// A signed-in browser for the e2e specs, without a real account.
//
// Since 2026-11-21 the app signs in with Supabase Auth: supabase-js keeps the
// session in localStorage under `SUPABASE_STORAGE_KEY` (lib/supabase.ts) and
// lib/auth-store.ts reads it from there. The specs used to seed the old
// h-space-api session ("hspace-auth"), which nothing reads any more, so every
// signed-in route redirected to /login. This seeds the current shape instead.
//
// Everything here is synthetic: a fixed fake user, an unsigned token that no
// server would accept, and no factors (so no two-step prompt). Specs still
// mock every Supabase and API call themselves.

/** `SUPABASE_STORAGE_KEY` in lib/supabase.ts. Kept literal so the specs don't import app code. */
export const SUPABASE_SESSION_KEY = "koriai-auth"

export const SYNTHETIC_USER_ID = "11111111-1111-4111-8111-111111111111"
export const SYNTHETIC_EMAIL = "browser-test@example.com"

/** Seconds; 2033-05-18 — far enough that supabase-js never tries to refresh. */
const EXPIRES_AT = 2_000_000_000

function base64Url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url")
}

/** An unsigned, clearly fake access token with the claims the app reads (`sub`, `exp`, `aal`). */
export function syntheticAccessToken(userId = SYNTHETIC_USER_ID): string {
  const header = base64Url({ alg: "HS256", typ: "JWT" })
  const payload = base64Url({
    sub: userId,
    aud: "authenticated",
    role: "authenticated",
    aal: "aal1",
    exp: EXPIRES_AT,
  })
  return `${header}.${payload}.synthetic-signature`
}

export function syntheticUser(userId = SYNTHETIC_USER_ID, name: string | null = null) {
  return {
    id: userId,
    aud: "authenticated",
    role: "authenticated",
    email: SYNTHETIC_EMAIL,
    user_metadata: name ? { name } : {},
    app_metadata: { provider: "email", providers: ["email"] },
    factors: [],
    created_at: "2026-01-01T00:00:00Z",
  }
}

/** The JSON supabase-js stores for a signed-in session. */
export function syntheticSessionJson(
  userId = SYNTHETIC_USER_ID,
  name: string | null = null,
): string {
  return JSON.stringify({
    access_token: syntheticAccessToken(userId),
    refresh_token: "synthetic-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: EXPIRES_AT,
    user: syntheticUser(userId, name),
  })
}

/** The cookie value @supabase/ssr stores: "base64-" + base64url(JSON). */
function sessionCookieValue(session: string): string {
  return `base64-${Buffer.from(session, "utf8").toString("base64url")}`
}

/**
 * Puts the synthetic session cookie in the browser context, for both local
 * host names. The server-side guard (proxy.ts) reads the cookie on the very
 * first request, before any page script could set it, and then checks the
 * token with the configured Supabase Auth server — in an e2e run, the local
 * stand-in (tests/e2e/stub-supabase-auth.mjs). Call it before `page.goto`.
 */
export async function seedSessionCookie(
  page: Page,
  { userId = SYNTHETIC_USER_ID, name = null }: { userId?: string; name?: string | null } = {},
): Promise<void> {
  const value = sessionCookieValue(syntheticSessionJson(userId, name))
  const chunks = value.match(/.{1,3180}/g) ?? [value]
  await page.context().addCookies(
    ["127.0.0.1", "localhost"].flatMap((domain) =>
      chunks.map((chunk, i) => ({
        name: chunks.length === 1 ? SUPABASE_SESSION_KEY : `${SUPABASE_SESSION_KEY}.${i}`,
        value: chunk,
        domain,
        path: "/",
        sameSite: "Lax" as const,
      })),
    ),
  )
}

/**
 * Seeds the synthetic session (and marks onboarding done) before any page
 * script runs. Call it before `page.goto`.
 */
export async function seedSyntheticSession(
  page: Page,
  { userId = SYNTHETIC_USER_ID, name = null }: { userId?: string; name?: string | null } = {},
): Promise<void> {
  await seedSessionCookie(page, { userId, name })
  await page.addInitScript(
    ({ key, session, userId }) => {
      // The session lives in a cookie (@supabase/ssr): "base64-" + base64url(JSON).
      const bytes = new TextEncoder().encode(session)
      let bin = ""
      bytes.forEach((b) => (bin += String.fromCharCode(b)))
      const value =
        "base64-" + btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
      // Chunked like supabase does when large (3180 chars per chunk).
      const chunks = value.match(/.{1,3180}/g) ?? [value]
      if (chunks.length === 1) document.cookie = `${key}=${value}; Path=/; SameSite=Lax`
      else chunks.forEach((c, i) => (document.cookie = `${key}.${i}=${c}; Path=/; SameSite=Lax`))
      window.localStorage.setItem(`hengo:onboarding:${userId}`, "done")
    },
    { key: SUPABASE_SESSION_KEY, session: syntheticSessionJson(userId, name), userId },
  )
}

/**
 * Answers Supabase Auth calls (`/auth/v1/*`) locally, in case supabase-js
 * asks the server about the seeded session. Register it after a spec's
 * catch-all `**\/*` route so it takes precedence.
 */
export async function answerSupabaseAuth(
  page: Page,
  { userId = SYNTHETIC_USER_ID, name = null }: { userId?: string; name?: string | null } = {},
): Promise<void> {
  const user = syntheticUser(userId, name)
  await page.route("**/auth/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith("/user")) return route.fulfill({ json: user })
    if (path.endsWith("/factors")) return route.fulfill({ json: [] })
    if (path.endsWith("/token"))
      return route.fulfill({ json: JSON.parse(syntheticSessionJson(userId, name)) })
    return route.fulfill({ json: {} })
  })
}
