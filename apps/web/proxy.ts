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

// Two jobs, both before anything renders.
//
// 1. SEC-01A gate (see lib/server/ai-switch.ts): when an AI / Notion-capture
//    switch is off, its API routes are answered here with 503, before any
//    session lookup, rate-limit query or provider call.
// 2. Content-Security-Policy with a per-request nonce for pages. The nonce is
//    passed to Next.js on the request's CSP header, which stamps it onto the
//    framework's own scripts; the root layout reads `x-nonce` for the theme
//    script. Because the nonce is per request, pages render dynamically.
//
// There is deliberately no signed-out redirect here: the Supabase session
// lives in localStorage (lib/supabase.ts), so the server cannot see it. The
// (main) layout still guards on the client.

function makeNonce(): string {
  return btoa(crypto.randomUUID())
}

export function proxy(request: NextRequest): Response {
  const { pathname } = request.nextUrl

  if (pathname === "/api/ai" || pathname.startsWith("/api/ai/")) {
    if (!isAiEnabled()) return aiDisabledResponse()
  } else if (pathname.startsWith("/api/integrations/notion")) {
    if (!isNotionCaptureEnabled())
      return aiDisabledResponse(NOTION_CAPTURE_DISABLED_MESSAGE, NOTION_CAPTURE_DISABLED_CODE)
  }

  // API routes return JSON; the CSP only matters for documents.
  if (pathname === "/api" || pathname.startsWith("/api/")) return NextResponse.next()

  const nonce = makeNonce()
  const hubApi = resolveHubApiConfig()
  const csp = buildContentSecurityPolicy({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    hubApiUrl: hubApi.enabled ? hubApi.baseUrl : undefined,
    development: process.env.NODE_ENV === "development",
    vercelPreview: process.env.VERCEL_ENV === "preview",
    nonce,
  })

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  matcher: [
    "/api/ai",
    "/api/ai/:path*",
    "/api/integrations/notion",
    "/api/integrations/notion/:path*",
    // Every page (not static assets, prefetches, or file-like paths).
    {
      source: "/((?!api/|mcp|_next/static|_next/image|.*\\..*).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
