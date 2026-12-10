import { createServerClient } from "@supabase/ssr"
import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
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

// Two jobs.
//
// 1. SEC-01A gate (see lib/server/ai-switch.ts): every AI route, present and
//    future, and Notion capture. When a switch is off the request is answered
//    here with 503, before any session lookup, rate-limit query or provider
//    call.
// 2. Server-side auth guard for the signed-in pages (lib/route-access.ts):
//    reads the Supabase session cookie, refreshes it, and redirects a
//    signed-out visitor to /login?next=… before any page HTML is sent. The
//    client guard in app/(main)/layout.tsx stays as a fallback (two-step
//    verification, a session that ends mid-visit). Public routes and every
//    other API route are never redirected.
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

  if (!isProtectedPath(pathname)) return NextResponse.next()

  const config = resolveSupabaseClientConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  )
  // Without Supabase config nobody can be signed in; leave it to the client guard.
  if (!config.configured) return NextResponse.next()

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
  if (signedIn) return response

  const target = new URL(loginHref(`${pathname}${request.nextUrl.search}`), request.url)
  const redirect = NextResponse.redirect(target)
  // Carry any cookie changes (e.g. clearing a dead session) and cache headers.
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === "cache-control") redirect.headers.set(key, value)
  })
  return redirect
}

export const config = {
  // AI + Notion routes for the SEC-01A gate, and every page (not other API
  // routes, Next internals, or files with an extension) for the auth guard.
  matcher: [
    "/api/ai",
    "/api/ai/:path*",
    "/api/integrations/notion",
    "/api/integrations/notion/:path*",
    "/((?!api/|mcp(?:/|$)|_next/|.*\\..*).*)",
  ],
}
