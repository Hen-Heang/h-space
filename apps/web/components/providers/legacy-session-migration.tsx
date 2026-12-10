"use client"

import { useEffect } from "react"

import { migrateLegacySession } from "@/lib/legacy-session-migration"
import { DEFAULT_AFTER_SIGN_IN, safeNextPath } from "@/lib/safe-next-path"
import { readSessionCookie } from "@/lib/session-cookie"
import { IS_SUPABASE_CONFIGURED, SUPABASE_STORAGE_KEY, supabase } from "@/lib/supabase"

// Sessions created before the cookie move live in localStorage, where the
// server proxy can't see them: such a user is bounced to /login on their first
// visit. This moves the session across (once) and, if they landed on /login,
// sends them on to where they were headed.
export function LegacySessionMigration() {
  useEffect(() => {
    if (!IS_SUPABASE_CONFIGURED) return
    void migrateLegacySession({
      storage: window.localStorage,
      storageKey: SUPABASE_STORAGE_KEY,
      hasCookieSession: readSessionCookie(document.cookie, SUPABASE_STORAGE_KEY) !== null,
      setSession: (tokens) => supabase.auth.setSession(tokens),
    }).then((result) => {
      if (result !== "migrated" || window.location.pathname !== "/login") return
      const next = safeNextPath(new URLSearchParams(window.location.search).get("next"))
      window.location.replace(next ?? DEFAULT_AFTER_SIGN_IN)
    })
  }, [])
  return null
}
