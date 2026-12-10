import { describe, expect, it } from "vitest"

import { phrasebookRedirectTarget, redirectTarget } from "./redirect-target"

describe("redirectTarget", () => {
  it("keeps the old query string", () => {
    expect(redirectTarget("/korean-coach?section=listening", { topic: "Code Review" })).toBe(
      "/korean-coach?section=listening&topic=Code+Review",
    )
  })

  it("never lets an old param override the target's own", () => {
    expect(redirectTarget("/vocab?type=mistakes", { type: "words" })).toBe("/vocab?type=mistakes")
  })

  it("drops params that no longer mean anything", () => {
    expect(redirectTarget("/learn", { mode: "x", a: ["1", "2"] }, ["mode"])).toBe("/learn?a=1&a=2")
  })
})

describe("phrasebookRedirectTarget", () => {
  it("maps each old mode to its Library chip", () => {
    expect(phrasebookRedirectTarget()).toBe("/vocab?type=phrases")
    expect(phrasebookRedirectTarget({ mode: "reading" })).toBe("/vocab?type=reading")
    expect(phrasebookRedirectTarget({ mode: "foundations" })).toBe("/vocab?type=grammar")
  })
})
