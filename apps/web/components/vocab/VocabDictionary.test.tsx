// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { VocabDictionary } from "@/components/vocab/VocabDictionary"
import type { VocabItem } from "@/lib/types"

function word(id: string, category: string): VocabItem {
  return {
    id,
    category,
    term: `단어${id}`,
    meaning: `meaning ${id}`,
    mastery: 10,
    nextReview: "2099-01-01T00:00:00.000Z",
    tags: [],
    easeFactor: 2.5,
    intervalDays: 1,
    repetitions: 1,
    lapses: 0,
  }
}

const words = [word("1", "Work"), word("2", "Food")]

function renderLibrary() {
  return render(<VocabDictionary words={words} loading={false} query="" onUpdate={() => {}} />)
}

describe("Library filters", () => {
  beforeEach(() => sessionStorage.clear())
  afterEach(cleanup)

  it("keeps the progress chips in view and the other filters behind one button", () => {
    renderLibrary()
    expect(screen.getByRole("button", { name: /^Weak/ })).toBeTruthy()
    expect(screen.queryByLabelText("Filter vocabulary by book")).toBeNull()
    expect(screen.queryByLabelText("Sort vocabulary words")).toBeNull()

    const filters = screen.getByRole("button", { name: "Filters" })
    expect(filters.getAttribute("aria-expanded")).toBe("false")
    fireEvent.click(filters)
    expect(filters.getAttribute("aria-expanded")).toBe("true")
    expect(screen.getByLabelText("Filter vocabulary by book")).toBeTruthy()
    expect(screen.getByLabelText("Sort vocabulary words")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Grid view" })).toBeTruthy()
  })

  it("remembers the view for the session and counts the hidden filters on the button", () => {
    sessionStorage.setItem(
      "koriai-vocab-library-view",
      JSON.stringify({ book: "core-300", pos: "verb", view: "grid" }),
    )
    renderLibrary()
    expect(screen.getByRole("button", { name: /Filters.*2 on/ })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy()
  })

  it("clears the filters but keeps the chosen layout", () => {
    sessionStorage.setItem(
      "koriai-vocab-library-view",
      JSON.stringify({ mastery: "weak", book: "core-300", view: "grid" }),
    )
    renderLibrary()
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }))
    const stored = JSON.parse(sessionStorage.getItem("koriai-vocab-library-view") ?? "{}")
    expect(stored).toMatchObject({ mastery: "all", book: "all", view: "grid" })
    expect(screen.getByRole("button", { name: "Filters" })).toBeTruthy()
  })
})
