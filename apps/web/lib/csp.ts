// Content-Security-Policy for apps/web (h-space-api docs/vault-design.md,
// threat T5). H-Vault decrypts in the browser, so the page itself is the
// boundary: if injected script runs, it could read an unlocked vault. The
// policy limits what such code could do — above all `connect-src`, which stops
// decrypted data being sent anywhere but the services listed here — and keeps
// third-party script origins to Google sign-in alone.
//
// Scripts are allowed by a per-request nonce (generated in proxy.ts, which
// Next.js reads back to stamp its own bootstrap scripts), so 'unsafe-inline'
// is not needed for script-src. Framework-free and tested (lib/csp.test.ts).

export type CspEnv = {
  supabaseUrl?: string
  /**
   * h-space-api, only while the Auth V2 Inbox pilot is switched on
   * (lib/auth-v2.ts resolveHubApiConfig). Absent = not allowed.
   */
  hubApiUrl?: string
  /** `next dev`: React needs eval and the dev server a websocket. */
  development?: boolean
  /** Vercel preview deployments inject the Vercel toolbar. */
  vercelPreview?: boolean
  /** Per-request nonce for inline/bootstrap scripts (see proxy.ts). */
  nonce?: string
}

function origin(url: string | undefined): string | null {
  if (!url?.trim()) return null
  try {
    return new URL(url.trim()).origin
  } catch {
    return null
  }
}

const GOOGLE_SIGN_IN = "https://accounts.google.com/gsi/"

export function buildContentSecurityPolicy(env: CspEnv): string {
  const supabase = origin(env.supabaseUrl)
  const preview = env.vercelPreview ? ["https://vercel.live"] : []

  const directives: Record<string, Array<string | null | false | undefined>> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      env.nonce && `'nonce-${env.nonce}'`,
      env.development && "'unsafe-eval'",
      `${GOOGLE_SIGN_IN}client`,
      ...preview,
    ],
    "style-src": ["'self'", "'unsafe-inline'", `${GOOGLE_SIGN_IN}style`],
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      supabase,
      supabase && supabase.replace(/^https:/, "wss:"),
      origin(env.hubApiUrl),
      GOOGLE_SIGN_IN,
      // Voice coach (WebRTC session set-up) and the calendar's weather badge.
      "https://api.openai.com",
      "https://api.open-meteo.com",
      env.development && "ws:",
      ...preview,
    ],
    "media-src": ["'self'", "blob:", "data:"],
    "frame-src": [GOOGLE_SIGN_IN, ...preview],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  }

  const policy = Object.entries(directives).map(([name, values]) => {
    const unique = [...new Set(values.filter((v): v is string => Boolean(v)))]
    return `${name} ${unique.join(" ")}`
  })
  if (!env.development) policy.push("upgrade-insecure-requests")
  return policy.join("; ")
}
