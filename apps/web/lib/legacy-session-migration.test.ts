import { describe, expect, it, vi } from "vitest"
import { migrateLegacySession } from "./legacy-session-migration"

const KEY = "koriai-auth"

function makeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => void data.delete(k),
    has: (k: string) => data.has(k),
  }
}

const legacy = JSON.stringify({ access_token: "a", refresh_token: "r", user: { id: "u" } })

describe("migrateLegacySession", () => {
  it("moves a localStorage session into the cookie session, then removes it", async () => {
    const storage = makeStorage({ [KEY]: legacy })
    const setSession = vi.fn().mockResolvedValue({ error: null })
    const result = await migrateLegacySession({
      storage,
      storageKey: KEY,
      hasCookieSession: false,
      setSession,
    })
    expect(setSession).toHaveBeenCalledWith({ access_token: "a", refresh_token: "r" })
    expect(storage.has(KEY)).toBe(false)
    expect(result).toBe("migrated")
  })

  it("does nothing when a cookie session already exists, but drops the stale entry", async () => {
    const storage = makeStorage({ [KEY]: legacy })
    const setSession = vi.fn()
    const result = await migrateLegacySession({
      storage,
      storageKey: KEY,
      hasCookieSession: true,
      setSession,
    })
    expect(setSession).not.toHaveBeenCalled()
    expect(storage.has(KEY)).toBe(false)
    expect(result).toBe("skipped")
  })

  it("does nothing without a legacy entry", async () => {
    const setSession = vi.fn()
    const result = await migrateLegacySession({
      storage: makeStorage(),
      storageKey: KEY,
      hasCookieSession: false,
      setSession,
    })
    expect(setSession).not.toHaveBeenCalled()
    expect(result).toBe("none")
  })

  it("keeps the legacy entry when setSession fails (never signs anyone out)", async () => {
    const storage = makeStorage({ [KEY]: legacy })
    const setSession = vi.fn().mockResolvedValue({ error: new Error("offline") })
    const result = await migrateLegacySession({
      storage,
      storageKey: KEY,
      hasCookieSession: false,
      setSession,
    })
    expect(storage.has(KEY)).toBe(true)
    expect(result).toBe("failed")
  })

  it("keeps the legacy entry when setSession throws", async () => {
    const storage = makeStorage({ [KEY]: legacy })
    const setSession = vi.fn().mockRejectedValue(new Error("boom"))
    expect(
      await migrateLegacySession({ storage, storageKey: KEY, hasCookieSession: false, setSession }),
    ).toBe("failed")
    expect(storage.has(KEY)).toBe(true)
  })

  it("leaves a malformed entry alone", async () => {
    const storage = makeStorage({ [KEY]: "{not json" })
    const setSession = vi.fn()
    expect(
      await migrateLegacySession({ storage, storageKey: KEY, hasCookieSession: false, setSession }),
    ).toBe("none")
    expect(setSession).not.toHaveBeenCalled()
  })
})
