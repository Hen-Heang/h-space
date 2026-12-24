import { createServerClient } from "@supabase/ssr"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { resolveHubApiConfig } from "@/lib/auth-v2"
import { buildContentSecurityPolicy } from "@/lib/csp"
import {
  aiDisabledResponse,
  isAiEnabled,
  isNotionCaptureEnabled,
  NOTION_CAPTURE_DISABLED_CODE,
  NOTION_CAPTURE_DISABLED_MESSAGE,
} from "@/lib/server/ai-switch"
import { isProtectedPath } from "@/lib/route-access"
import { loginHref } from "@/lib/safe-next-path"
import { resolveSupabaseClientConfig, SUPABASE_STORAGE_KEY } from "@/lib/supabase-config"

// Three jobs, all before anything renders.
//
// 1. SEC-01A gate (see lib/server/ai-switch.ts): every AI route, present and
//    future, and Notion capture. When a switch is off the request is answered
//    here with 503, before any session lookup, rate-limit query or provider
//    call.
// 2. Server-side auth guard for the signed-in pages (lib/route-access.ts):
//    reads the Supabase session cookie, refreshes it, and redirects a
//    signed-out visitor to /login?next=… before any page HTML is sent. The
//    client guard in app/(main)/layout.tsx stays as a fallback (two-step
//    verification, a session that ends mid-visit). It also sends a signed-in
//    visitor from the landing page to Home. Other public routes and every
//    other API route are never redirected.
// 3. Content-Security-Policy with a per-request nonce for pages. The nonce is
//    passed to Next.js on the request's CSP header, which stamps it onto the
//    framework's own scripts; the root layout reads `x-nonce` for the theme
//    script. Because the nonce is per request, pages render dynamically.

function makeNonce(): string {
  return btoa(crypto.randomUUID())
}

/**
 * The auth guard. Returns a redirect for a visitor who should be on another
 * page, or the cookies/headers a refreshed session needs on the page response
 * (or null when there is nothing to carry over). Refreshed cookies are also
 * written onto `request.cookies`, so the page render sees them.
 *
 * Two visitors are redirected: a signed-out one on a signed-in page, to
 * /login, and a signed-in one on the landing page, to /home. The second is
 * for apps installed while the manifest's start_url was "/": an iPhone keeps
 * the address it was installed with.
 */
async function guardSignedInPage(
  request: NextRequest,
): Promise<{ redirect: Response } | { carry: NextResponse | null }> {
  const { pathname } = request.nextUrl
  const onLanding = pathname === "/"
  if (!onLanding && !isProtectedPath(pathname)) return { carry: null }

  const config = resolveSupabaseClientConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  )
  // Without Supabase config nobody can be signed in; leave it to the client guard.
  if (!config.configured) return { carry: null }

  let response = NextResponse.next({ request })
  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: { name: SUPABASE_STORAGE_KEY },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet)
          response.cookies.set(name, value, options)
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value)
      },
    },
  })

  let signedIn = false
  try {
    const { data } = await supabase.auth.getClaims()
    signedIn = Boolean(data?.claims?.sub)
  } catch {
    signedIn = false
  }
  const staysHere = onLanding ? !signedIn : signedIn
  if (staysHere) return { carry: response }

  const target = new URL(
    onLanding ? "/home" : loginHref(`${pathname}${request.nextUrl.search}`),
    request.url,
  )
  const redirect = NextResponse.redirect(target)
  // Carry any cookie changes (e.g. clearing a dead session) and cache headers.
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === "cache-control") redirect.headers.set(key, value)
  })
  return { redirect }
}

export async function proxy(request: NextRequest): Promise<Response> {
  const { pathname } = request.nextUrl

  if (pathname === "/api/ai" || pathname.startsWith("/api/ai/")) {
    if (!isAiEnabled()) return aiDisabledResponse()
    return NextResponse.next()
  }
  if (pathname.startsWith("/api/integrations/notion")) {
    if (!isNotionCaptureEnabled())
      return aiDisabledResponse(NOTION_CAPTURE_DISABLED_MESSAGE, NOTION_CAPTURE_DISABLED_CODE)
    return NextResponse.next()
  }
  // Other API routes return JSON: no auth redirect, and the CSP only matters
  // for documents.
  if (pathname === "/api" || pathname.startsWith("/api/")) return NextResponse.next()

  const guard = await guardSignedInPage(request)
  if ("redirect" in guard) return guard.redirect

  const nonce = makeNonce()
  const hubApi = resolveHubApiConfig()
  const csp = buildContentSecurityPolicy({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    hubApiUrl: hubApi.enabled ? hubApi.baseUrl : undefined,
    development: process.env.NODE_ENV === "development",
    vercelPreview: process.env.VERCEL_ENV === "preview",
    nonce,
  })

  // Built after the guard, so a refreshed session cookie is included.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  if (guard.carry) {
    guard.carry.cookies.getAll().forEach((c) => response.cookies.set(c))
    guard.carry.headers.forEach((value, key) => {
      const k = key.toLowerCase()
      if (k === "set-cookie" || k.startsWith("x-middleware-")) return
      response.headers.set(key, value)
    })
  }
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  // AI + Notion routes for the SEC-01A gate, and every page (not other API
  // routes, Next internals, or files with an extension) for the auth guard
  // and the CSP. Prefetches are included on purpose: the auth guard must not
  // be skippable by sending a prefetch header.
  matcher: [
    "/api/ai",
    "/api/ai/:path*",
    "/api/integrations/notion",
    "/api/integrations/notion/:path*",
    "/((?!api/|mcp(?:/|$)|_next/|.*\\..*).*)",
  ],
}
