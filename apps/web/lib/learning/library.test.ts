import { describe, expect, it } from "vitest"

import { libraryHref, matchesLibraryQuery, parseLibraryType } from "./library"

describe("parseLibraryType", () => {
  it("reads ?type=", () => {
    expect(parseLibraryType(new URLSearchParams("type=reading"))).toBe("reading")
    expect(parseLibraryType(new URLSearchParams("type=mistakes"))).toBe("mistakes")
  })

  it("keeps the old ?tab=phrases deep link working", () => {
    expect(parseLibraryType(new URLSearchParams("tab=phrases"))).toBe("phrases")
  })

  it("falls back to words for unknown or missing values", () => {
    expect(parseLibraryType(new URLSearchParams(""))).toBe("words")
    expect(parseLibraryType(new URLSearchParams("type=nope"))).toBe("words")
    expect(parseLibraryType(new URLSearchParams("tab=courses"))).toBe("words")
  })
})

describe("libraryHref", () => {
  it("keeps Words on the bare page", () => {
    expect(libraryHref("words")).toBe("/vocab")
    expect(libraryHref("grammar")).toBe("/vocab?type=grammar")
  })
})

describe("matchesLibraryQuery", () => {
  it("matches any field, case-insensitively", () => {
    expect(matchesLibraryQuery("HELLO", ["안녕", "hello there"])).toBe(true)
    expect(matchesLibraryQuery("bye", ["안녕", null, undefined])).toBe(false)
  })

  it("matches everything for an empty query", () => {
    expect(matchesLibraryQuery("  ", [])).toBe(true)
  })
})
