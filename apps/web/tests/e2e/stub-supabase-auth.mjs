// A local stand-in for Supabase Auth, for Playwright runs only.
//
// Since 2026-12-10 the server-side guard (proxy.ts) checks the session cookie
// with the configured Supabase Auth server before it sends a signed-in page.
// The specs fake every Supabase call in the browser (`page.route`), but that
// check is made by the Next.js server, where no browser mock applies — so
// with an unreachable Supabase origin every signed-in spec landed on /login.
//
// This answers that one call. It accepts only the specs' own unsigned token
// (tests/e2e/synthetic-session.ts: signature part "synthetic-signature") for
// the one synthetic user id, and returns that fixed fake user; anything else
// is 401 — a token naming any other id, a real account's included, is
// refused. It listens on 127.0.0.1 only, holds no data, and is never part of
// the app: only playwright.config.ts starts it, next to a loopback-only dev
// server that is pointed at it instead of at a real Supabase project and is
// started without database or model-provider settings.
//
// It checks neither signature nor expiry, so no browser spec can catch a
// regression in those; proxy.test.ts covers the guard itself.
//
//   node tests/e2e/stub-supabase-auth.mjs [port]
import http from "node:http"

const port = Number(process.argv[2] ?? process.env.E2E_STUB_AUTH_PORT ?? 54399)
const SYNTHETIC_SIGNATURE = "synthetic-signature"
/** `SYNTHETIC_USER_ID` in tests/e2e/synthetic-session.ts — the only id every spec uses. */
const SYNTHETIC_USER_ID = "11111111-1111-4111-8111-111111111111"

function subjectOf(authorization) {
  const token = (authorization ?? "").replace(/^Bearer\s+/i, "")
  const [, payload, signature] = token.split(".")
  if (!payload || signature !== SYNTHETIC_SIGNATURE) return null
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    return claims.sub === SYNTHETIC_USER_ID ? SYNTHETIC_USER_ID : null
  } catch {
    return null
  }
}

const server = http.createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname
  const send = (status, body) => {
    response.writeHead(status, { "content-type": "application/json" })
    response.end(JSON.stringify(body))
  }
  if (path === "/health") return send(200, { ok: true })
  if (path === "/auth/v1/user") {
    const id = subjectOf(request.headers.authorization)
    if (!id) return send(401, { code: 401, msg: "Not a synthetic session" })
    return send(200, {
      id,
      aud: "authenticated",
      role: "authenticated",
      email: "browser-test@example.com",
      user_metadata: {},
      app_metadata: { provider: "email", providers: ["email"] },
      factors: [],
      created_at: "2026-01-01T00:00:00Z",
    })
  }
  return send(404, {})
})

server.listen(port, "127.0.0.1", () => {
  console.log(`stub Supabase Auth on http://127.0.0.1:${port}`)
})
