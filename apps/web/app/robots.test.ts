import { readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import robots, { APP_ROUTE_PREFIXES } from "./robots"

describe("robots", () => {
  it("disallows every (main) route folder", () => {
    const folders = readdirSync(join(__dirname, "(main)"), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
    expect([...APP_ROUTE_PREFIXES].sort()).toEqual(folders.sort())
  })

  it("keeps public pages crawlable", () => {
    const rules = robots().rules
    const disallow = ([] as Array<string>).concat(
      ...(Array.isArray(rules) ? rules : [rules]).map((r) => r.disallow ?? []),
    )
    for (const path of ["/", "/login", "/terms", "/privacy"]) expect(disallow).not.toContain(path)
    expect(disallow).toContain("/api/")
    expect(disallow).toContain("/vault")
  })
})
