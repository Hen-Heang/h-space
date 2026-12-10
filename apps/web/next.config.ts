import type { NextConfig } from "next"

import { isNotesEnabled } from "./lib/feature-flags"

const nextConfig: NextConfig = {
  // Notes is retired unless NEXT_PUBLIC_FEATURE_NOTES=true (lib/feature-flags.ts):
  // old /notes bookmarks get a real HTTP redirect to the Inbox before anything
  // renders. Temporary (307), not permanent, so browsers don't cache it and
  // turning the flag back on works immediately. app/(main)/notes/layout.tsx
  // redirects too, so the Notes pages never mount even without this rule.
  async redirects() {
    if (isNotesEnabled()) return []
    return [
      { source: "/notes", destination: "/inbox", permanent: false },
      { source: "/notes/:path*", destination: "/inbox", permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Content-Security-Policy is per-request (nonce): see proxy.ts.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ]
  },
}

export default nextConfig
