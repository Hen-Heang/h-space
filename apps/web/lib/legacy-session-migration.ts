// One-time move of a pre-cookie session (localStorage `koriai-auth`) into the
// cookie session the server proxy can see. Never signs anyone out: the old
// entry is only removed after setSession succeeds.

export type MigrationResult = "migrated" | "skipped" | "none" | "failed"

interface MigrationDeps {
  storage: Pick<Storage, "getItem" | "removeItem">
  storageKey: string
  hasCookieSession: boolean
  setSession: (tokens: {
    access_token: string
    refresh_token: string
  }) => Promise<{ error: unknown }>
}

export async function migrateLegacySession(deps: MigrationDeps): Promise<MigrationResult> {
  const { storage, storageKey, hasCookieSession, setSession } = deps
  const raw = storage.getItem(storageKey)
  if (!raw) return "none"
  if (hasCookieSession) {
    // The cookie session wins; the old copy is stale.
    storage.removeItem(storageKey)
    return "skipped"
  }
  let parsed: { access_token?: unknown; refresh_token?: unknown }
  try {
    parsed = JSON.parse(raw)
  } catch {
    return "none"
  }
  if (typeof parsed?.access_token !== "string" || typeof parsed?.refresh_token !== "string") {
    return "none"
  }
  try {
    const { error } = await setSession({
      access_token: parsed.access_token,
      refresh_token: parsed.refresh_token,
    })
    if (error) return "failed"
  } catch {
    return "failed"
  }
  storage.removeItem(storageKey)
  return "migrated"
}
