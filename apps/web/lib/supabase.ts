import { createBrowserClient } from "@supabase/ssr"

import { resolveSupabaseClientConfig, SUPABASE_STORAGE_KEY } from "@/lib/supabase-config"

export { resolveSupabaseClientConfig, SUPABASE_STORAGE_KEY }

// Single Supabase client for the whole app (browser-side). KoriAI shares the
// Supabase project with Orbit/DailyGoalMap — KoriAI-owned tables are prefixed
// `kori_`; the goals/tasks domain reuses Orbit's original tables and RPCs.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""

export const SUPABASE_CONFIGURATION_MESSAGE =
  "Supabase is not configured. Copy .env.example to .env.local, set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then restart the dev server."

const clientConfig = resolveSupabaseClientConfig(SUPABASE_URL, SUPABASE_KEY)

export const IS_SUPABASE_CONFIGURED = clientConfig.configured

export function assertSupabaseConfigured(): void {
  if (!IS_SUPABASE_CONFIGURED) throw new Error(SUPABASE_CONFIGURATION_MESSAGE)
}

// Keep public routes renderable before a developer has created .env.local.
// Data and auth operations explicitly guard this inert fallback.
//
// Sign-in is Supabase Auth (lib/api/auth.ts, lib/auth-store.ts). @supabase/ssr
// keeps the session in a cookie (readable by proxy.ts) and supabase-js
// refreshes it itself; every query carries the session token, so RLS sees
// auth.uid(). createBrowserClient uses the PKCE flow, and detectSessionInUrl
// picks up the code from a password-reset link on /reset-password.
export const supabase = createBrowserClient(clientConfig.url, clientConfig.key, {
  cookieOptions: { name: SUPABASE_STORAGE_KEY },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
