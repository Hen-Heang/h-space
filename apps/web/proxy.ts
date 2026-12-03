import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import {
  aiDisabledResponse,
  isAiEnabled,
  isNotionCaptureEnabled,
  NOTION_CAPTURE_DISABLED_CODE,
  NOTION_CAPTURE_DISABLED_MESSAGE,
} from "@/lib/server/ai-switch"

// SEC-01A gate (see lib/server/ai-switch.ts). Runs only for the paths in
// `config.matcher`: every AI route, present and future, and Notion capture.
// When a switch is off the request is answered here with 503, before any
// session lookup, rate-limit query or provider call. Everything else in the
// app (Finance, Vault, MCP, pages) never reaches this function.
export function proxy(request: NextRequest): Response {
  const { pathname } = request.nextUrl

  if (pathname === "/api/ai" || pathname.startsWith("/api/ai/")) {
    if (!isAiEnabled()) return aiDisabledResponse()
  } else if (pathname.startsWith("/api/integrations/notion")) {
    if (!isNotionCaptureEnabled())
      return aiDisabledResponse(NOTION_CAPTURE_DISABLED_MESSAGE, NOTION_CAPTURE_DISABLED_CODE)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/api/ai",
    "/api/ai/:path*",
    "/api/integrations/notion",
    "/api/integrations/notion/:path*",
  ],
}
