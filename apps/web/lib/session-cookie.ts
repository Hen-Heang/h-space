// Synchronous reader for the Supabase session cookie written by
// @supabase/ssr's createBrowserClient (lib/supabase.ts). The cookie value is
// "base64-" + base64url(JSON), split into `<name>.0`, `<name>.1`, ... when
// large. Framework-free so auth-store can read it during render.
import { stringFromBase64URL } from "@supabase/ssr"

const BASE64_PREFIX = "base64-"

function parseCookies(header: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const part of header.split(";")) {
    const i = part.indexOf("=")
    if (i < 0) continue
    const name = part.slice(0, i).trim()
    let value = part.slice(i + 1).trim()
    try {
      value = decodeURIComponent(value)
    } catch {
      /* keep raw */
    }
    out.set(name, value)
  }
  return out
}

/** The session JSON stored under cookie `name`, or null. */
export function readSessionCookie<T = unknown>(header: string, name: string): T | null {
  const cookies = parseCookies(header)
  let value = cookies.get(name) ?? null
  if (value === null) {
    const chunks: string[] = []
    for (let i = 0; cookies.has(`${name}.${i}`); i++) chunks.push(cookies.get(`${name}.${i}`)!)
    if (chunks.length === 0) return null
    value = chunks.join("")
  }
  try {
    const json = value.startsWith(BASE64_PREFIX)
      ? stringFromBase64URL(value.slice(BASE64_PREFIX.length))
      : value
    return JSON.parse(json) as T
  } catch {
    return null
  }
}

/** Expires the session cookie and any chunks (used when sign-out can't reach supabase-js). */
export function clearSessionCookie(name: string): void {
  if (typeof document === "undefined") return
  const names = [name]
  for (const key of parseCookies(document.cookie).keys()) {
    if (key.startsWith(`${name}.`)) names.push(key)
  }
  for (const key of names) {
    document.cookie = `${key}=; Path=/; Max-Age=0; SameSite=Lax`
  }
}
