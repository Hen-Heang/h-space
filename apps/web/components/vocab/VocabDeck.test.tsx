// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { VocabDeck } from "@/components/vocab/VocabDeck"
import type { VocabItem } from "@/lib/types"

function makeItems(count: number): VocabItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `w${i}`,
    category: "Big deck",
    term: `단어${i}`,
    meaning: `meaning ${i}`,
    mastery: 10,
    nextReview: "2099-01-01T00:00:00.000Z",
    tags: [],
    easeFactor: 2.5,
    intervalDays: 1,
    repetitions: 1,
    lapses: 0,
  }))
}

describe("VocabDeck", () => {
  it("renders every row for a small deck", () => {
    render(<VocabDeck name="Small" items={makeItems(10)} defaultOpen onUpdate={() => {}} />)
    expect(screen.queryByTestId("virtual-word-list")).toBeNull()
    expect(screen.getAllByRole("button", { name: /^Open 단어/ })).toHaveLength(10)
  })

  it("virtualises a large deck instead of mounting every row", () => {
    render(<VocabDeck name="Big" items={makeItems(1000)} defaultOpen onUpdate={() => {}} />)
    expect(screen.getByTestId("virtual-word-list")).toBeTruthy()
    const rows = screen.getAllByRole("button", { name: /^Open 단어/ })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThan(100)
  })
})
