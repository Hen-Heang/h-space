import { readdirSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { isProtectedPath, PROTECTED_PREFIXES } from "./route-access"

describe("route access", () => {
  it("lists every app/(main) route directory", () => {
    const dir = path.join(__dirname, "..", "app", "(main)")
    const routes = readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => `/${e.name}`)
      .sort()
    expect([...PROTECTED_PREFIXES].sort()).toEqual(routes)
  })

  it("matches nested paths only on a segment boundary", () => {
    expect(isProtectedPath("/notes/abc")).toBe(true)
    expect(isProtectedPath("/oauth/consent")).toBe(true)
    expect(isProtectedPath("/notesx")).toBe(false)
    expect(isProtectedPath("/")).toBe(false)
    for (const p of [
      "/login",
      "/register",
      "/auth/callback",
      "/terms",
      "/privacy",
      "/mcp",
      "/api/finance/x",
    ])
      expect(isProtectedPath(p)).toBe(false)
  })
})
