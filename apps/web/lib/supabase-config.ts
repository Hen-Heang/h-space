// Server-safe pieces of the Supabase setup (no client is created here), so
// proxy.ts can use them without importing the browser client.

// Name of the cookie that holds the session (plus `.0`, `.1` chunks when
// large). Cookies, not localStorage, so the server proxy (proxy.ts) can see the
// session. Load-bearing: lib/auth-store.ts reads it synchronously for
// render-time guards, and sessions from before the cookie move lived in
// localStorage under this same key (lib/legacy-session-migration.ts).
export const SUPABASE_STORAGE_KEY = "koriai-auth"

const MISSING_SUPABASE_URL = "https://missing-supabase-config.invalid"
const MISSING_SUPABASE_KEY = "missing-supabase-publishable-key"

export function resolveSupabaseClientConfig(
  url: string | undefined,
  key: string | undefined,
): { url: string; key: string; configured: boolean } {
  const normalizedUrl = url?.trim() ?? ""
  const normalizedKey = key?.trim() ?? ""
  const configured = normalizedUrl.length > 0 && normalizedKey.length > 0
  return {
    url: configured ? normalizedUrl : MISSING_SUPABASE_URL,
    key: configured ? normalizedKey : MISSING_SUPABASE_KEY,
    configured,
  }
}
