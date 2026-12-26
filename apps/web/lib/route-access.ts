// Which page routes need a signed-in user. Mirrors the app/(main) route group
// (whose layout is the client-side guard) — route-access.test.ts fails if a
// directory is added there without being listed here. Public pages (landing,
// auth pages, /auth/callback, /terms, /privacy, /reports-print, /mcp, api)
// are deliberately absent.
export const PROTECTED_PREFIXES = [
  "/account",
  "/achievements",
  "/apps",
  "/ask-hengo",
  "/chat",
  "/daily-phrase",
  "/dashboard",
  "/finance",
  "/focus",
  "/goals",
  "/growth",
  "/history",
  "/home",
  "/inbox",
  "/insights",
  "/interview",
  "/korean-coach",
  "/learn",
  "/listening",
  "/mistakes",
  "/notes",
  "/oauth",
  "/phrasebook",
  "/practice",
  "/progress",
  "/reading",
  "/review",
  "/roadmap",
  "/scenarios",
  "/settings",
  "/statistics",
  "/study-packs",
  "/timeline",
  "/vault",
  "/vocab",
] as const

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
