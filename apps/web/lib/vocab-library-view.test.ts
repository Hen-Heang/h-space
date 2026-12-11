import { describe, expect, it } from "vitest"

import { countPanelFilters, DEFAULT_LIBRARY_VIEW, parseLibraryView } from "./vocab-library-view"

describe("parseLibraryView", () => {
  it("falls back to the defaults for missing or broken storage", () => {
    expect(parseLibraryView(null)).toEqual(DEFAULT_LIBRARY_VIEW)
    expect(parseLibraryView("not json")).toEqual(DEFAULT_LIBRARY_VIEW)
    expect(parseLibraryView("42")).toEqual(DEFAULT_LIBRARY_VIEW)
  })

  it("keeps known values and resets unknown ones field by field", () => {
    const view = parseLibraryView(
      JSON.stringify({ mastery: "weak", book: "core-300", pos: "spaceship", view: "grid" }),
    )
    expect(view).toEqual({
      ...DEFAULT_LIBRARY_VIEW,
      mastery: "weak",
      book: "core-300",
      view: "grid",
    })
  })
})

describe("countPanelFilters", () => {
  it("counts only the filters behind the Filters button", () => {
    expect(countPanelFilters(DEFAULT_LIBRARY_VIEW)).toBe(0)
    expect(
      countPanelFilters({
        ...DEFAULT_LIBRARY_VIEW,
        book: "core-300",
        pos: "verb",
        mastery: "weak",
        sort: "due",
      }),
    ).toBe(2)
  })
})
