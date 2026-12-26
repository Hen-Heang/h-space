import type { MetadataRoute } from "next"

import { SITE_URL } from "@/lib/site-url"

// Public pages (/, /login, /terms, /privacy) stay crawlable so crawlers can
// read their noindex meta (set in app/layout.tsx); everything behind sign-in is
// disallowed outright.
export const APP_ROUTE_PREFIXES = [
  "account",
  "achievements",
  "apps",
  "ask-hengo",
  "chat",
  "daily-phrase",
  "dashboard",
  "finance",
  "focus",
  "goals",
  "growth",
  "history",
  "home",
  "inbox",
  "insights",
  "interview",
  "korean-coach",
  "learn",
  "listening",
  "mistakes",
  "notes",
  "oauth",
  "phrasebook",
  "practice",
  "progress",
  "reading",
  "review",
  "roadmap",
  "scenarios",
  "settings",
  "statistics",
  "study-packs",
  "timeline",
  "vault",
  "vocab",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        disallow: [
          "/api/",
          "/mcp",
          "/auth/",
          "/reports-print",
          ...APP_ROUTE_PREFIXES.map((p) => `/${p}`),
        ],
      },
    ],
    host: SITE_URL,
  }
}
