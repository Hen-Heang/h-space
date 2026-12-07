// The app's canonical public origin: one place instead of hard-coded links.
// NEXT_PUBLIC_SITE_URL may override it (it is inlined at build time, so it
// must stay a public value — never a secret). Other domains, such as
// space.henheang.site, only redirect here, so links always use this origin.
// Database functions (push deep links in supabase/migrations) and
// MCP_RESOURCE_URL keep their own copy; change those with a migration/env
// update if the canonical origin ever moves.

const DEFAULT_SITE_URL = "https://hengo.henheang.site"

export function resolveSiteUrl(value: string | undefined): string {
  const raw = value?.trim()
  if (!raw) return DEFAULT_SITE_URL
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" && url.protocol !== "http:") return DEFAULT_SITE_URL
    return url.origin
  } catch {
    return DEFAULT_SITE_URL
  }
}

export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)

// Absolute link on the canonical origin, e.g. siteUrl("/inbox").
export function siteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}
