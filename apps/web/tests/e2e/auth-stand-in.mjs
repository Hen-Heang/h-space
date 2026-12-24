// Stands in for Supabase Auth on this computer, for the signed-in browser specs.
//
// proxy.ts asks Supabase Auth who is signed in before it sends a page, and a
// spec can't answer that request: it comes from the server, not the browser.
// Without an answer every signed-in page redirects to /login. This accepts
// only the made-up token from synthetic-session.ts.
//
// playwright.config.ts starts it together with the app. With
// PLAYWRIGHT_BASE_URL, start both yourself:
//
//   node tests/e2e/auth-stand-in.mjs
//
// and the app with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54399 and
// NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key.
import { createServer } from "node:http"

const PORT = 54399
const user = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "browser-test@example.com",
  user_metadata: {},
  app_metadata: {},
  factors: [],
}

createServer((request, response) => {
  const known =
    request.url?.startsWith("/auth/v1/user") &&
    request.headers.authorization?.endsWith(".synthetic-signature")
  response.writeHead(known ? 200 : 401, { "content-type": "application/json" })
  response.end(JSON.stringify(known ? user : { error_code: "bad_jwt", msg: "Not accepted" }))
}).listen(PORT, "127.0.0.1", () => console.log(`Auth stand-in: http://127.0.0.1:${PORT}`))
