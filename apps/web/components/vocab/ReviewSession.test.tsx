/** @vitest-environment jsdom */

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/api", () => ({
  vocabApi: { lookup: vi.fn(), getBestStreak: vi.fn(async () => ({ bestStreak: 0 })) },
}))
vi.mock("@/lib/vocab-best-streak-store", () => ({
  loadBestStreak: vi.fn(async () => 0),
  submitBestStreak: vi.fn(async (n: number) => n),
}))

import type { VocabItem } from "@/lib/types"
import { ReviewSession } from "./ReviewSession"

beforeAll(() => {
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  ;(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO
})

afterEach(cleanup)

function word(id: string, term: string): VocabItem {
  return {
    id,
    category: "Work",
    term,
    meaning: `meaning of ${term}`,
    mastery: 0,
    nextReview: "2026-01-01T00:00:00Z",
    tags: [],
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
  }
}

const due = [word("a", "안건"), word("b", "회의")]

function renderSession(onRate = vi.fn()) {
  render(<ReviewSession dueToday={due} dueCount={2} allWords={due} onRate={onRate} />)
  return onRate
}

function startReview() {
  fireEvent.click(screen.getByRole("button", { name: "Start review" }))
  return screen.getByRole("dialog", { name: "Memory Lab — review session" })
}

function flipAndGrade(label: RegExp) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }))
  })
  fireEvent.click(screen.getByRole("button", { name: label }))
}

describe("Memory Lab review session", () => {
  it("leads with the batch and opens the session as a named dialog", () => {
    renderSession()
    expect(screen.getByRole("heading", { name: "Review 2 words" })).toBeTruthy()
    const dialog = startReview()
    // Korean terms are marked up for screen readers and CJK line breaking.
    expect(dialog.querySelector('[lang="ko"]')).not.toBeNull()
  })

  it("saves each grade through onRate", () => {
    const onRate = renderSession()
    startReview()
    flipAndGrade(/^Good/)
    expect(onRate).toHaveBeenCalledTimes(1)
    expect(onRate.mock.calls[0][1]).toBe("GOOD")
  })

  it("asks before leaving once something is graded, and can keep reviewing", () => {
    renderSession()
    startReview()
    flipAndGrade(/^Good/)

    fireEvent.click(screen.getByRole("button", { name: "Leave review" }))
    const confirm = screen.getByRole("alertdialog", { name: "Leave this review?" })
    fireEvent.click(within(confirm).getByRole("button", { name: "Keep reviewing" }))
    expect(screen.getByRole("dialog", { name: "Memory Lab — review session" })).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Leave review" }))
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Leave" }))
    expect(screen.getByRole("dialog", { name: "Memory Lab — set up a review" })).toBeTruthy()
  })

  it("leaves straight away when nothing has been graded yet", () => {
    renderSession()
    startReview()
    fireEvent.click(screen.getByRole("button", { name: "Leave review" }))
    expect(screen.queryByRole("alertdialog")).toBeNull()
    expect(screen.getByRole("dialog", { name: "Memory Lab — set up a review" })).toBeTruthy()
  })

  it("closes the setup screen with Escape", () => {
    renderSession()
    fireEvent.click(screen.getByRole("button", { name: "Customize" }))
    const dialog = screen.getByRole("dialog", { name: "Memory Lab — set up a review" })
    fireEvent.keyDown(dialog, { key: "Escape" })
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByRole("button", { name: "Start review" })).toBeTruthy()
  })
})

describe("Memory Lab quiz keyboard", () => {
  const four = [word("a", "안건"), word("b", "회의"), word("c", "보고"), word("d", "결재")]

  function startQuiz(onRate = vi.fn()) {
    render(<ReviewSession dueToday={four} dueCount={4} allWords={four} onRate={onRate} />)
    fireEvent.click(screen.getByRole("button", { name: "Customize" }))
    fireEvent.click(screen.getByRole("button", { name: "Quiz" }))
    fireEvent.click(screen.getByRole("button", { name: "Review 4 due" }))
    return onRate
  }

  function pressKey(key: string) {
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key }))
    })
  }

  it("picks an option with 1-4 and moves on with Enter", () => {
    const onRate = startQuiz()
    const options = screen
      .getAllByRole("button")
      .filter((b) => b.getAttribute("aria-keyshortcuts") !== null)
    expect(options.map((b) => b.getAttribute("aria-keyshortcuts"))).toEqual(["1", "2", "3", "4"])

    pressKey("2")
    expect(options.every((b) => (b as HTMLButtonElement).disabled)).toBe(true)
    expect(onRate).not.toHaveBeenCalled()

    pressKey("Enter")
    expect(onRate).toHaveBeenCalledTimes(1)
    expect(["GOOD", "AGAIN"]).toContain(onRate.mock.calls[0][1])
  })

  it("doesn't grade twice when Enter lands on the focused Next button", () => {
    const onRate = startQuiz()
    pressKey("1")
    const nextButton = screen.getByRole("button", { name: "Next word" })
    // The window listener must ignore Enter aimed at a button; the button's
    // own activation (the click) is what advances.
    fireEvent.keyDown(nextButton, { key: "Enter" })
    expect(onRate).not.toHaveBeenCalled()
    fireEvent.click(nextButton)
    expect(onRate).toHaveBeenCalledTimes(1)
  })
})

describe("Memory Lab session scope", () => {
  const overdue = "2026-01-01T00:00:00Z"
  const future = "2099-01-01T00:00:00Z"
  function card(id: string, category: string, nextReview: string, mastery = 0): VocabItem {
    return { ...word(id, `단어${id}`), category, nextReview, mastery }
  }

  it("reviews a deck's own due cards even when the server batch has none of them", () => {
    // The server batch (dueToday) is the most overdue cards across all decks;
    // here it holds only "Work" cards, while the "Food" deck has its own due cards.
    const work = [card("w1", "Work", overdue), card("w2", "Work", overdue)]
    const food = [card("f1", "Food", overdue), card("f2", "Food", future)]
    const onFocusHandled = vi.fn()
    render(
      <ReviewSession
        dueToday={work}
        dueCount={3}
        allWords={[...work, ...food]}
        onRate={vi.fn()}
        focusCategory="Food"
        onFocusHandled={onFocusHandled}
      />,
    )
    // Only the one due Food card, not "practice the deck".
    expect(screen.getByRole("button", { name: "Review 1 due" })).toBeTruthy()
  })

  it("practices one batch of the weakest words when nothing is due", () => {
    const many = Array.from({ length: 60 }, (_, i) =>
      card(String(i), "Work", future, i < 20 ? 5 : 90),
    )
    render(<ReviewSession dueToday={[]} dueCount={0} allWords={many} onRate={vi.fn()} />)
    fireEvent.click(screen.getByRole("button", { name: "Customize" }))
    fireEvent.click(screen.getByRole("button", { name: "Practice 20 weakest words" }))
    const dialog = screen.getByRole("dialog", { name: "Memory Lab — review session" })
    expect(within(dialog).getByText(/of 20\b/)).toBeTruthy()
  })
})

describe("Memory Lab listen mode", () => {
  it("speaks with the browser voice, without the server voice, while AI is off", async () => {
    const browserSpeech = await import("@/lib/browser-speech")
    const speakButton = await import("@/components/ui/SpeakButton")
    const speak = vi.spyOn(browserSpeech, "speakInBrowser").mockReturnValue(() => {})
    const serverVoice = vi.spyOn(speakButton, "getCachedAudioUrl")

    render(<ReviewSession dueToday={due} dueCount={2} allWords={due} onRate={vi.fn()} />)
    fireEvent.click(screen.getByRole("button", { name: "Customize" }))
    fireEvent.click(screen.getByRole("button", { name: "Listen" }))
    fireEvent.click(screen.getByRole("button", { name: "Review 2 due" }))

    // The card auto-plays on arrival, and the speaker button replays it.
    await act(async () => {})
    expect(speak).toHaveBeenCalled()
    const firstTerm = speak.mock.calls[0][0]
    expect(["안건", "회의"]).toContain(firstTerm)

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Play audio" }))
    })
    expect(speak.mock.calls.length).toBeGreaterThanOrEqual(2)
    expect(serverVoice).not.toHaveBeenCalled()
    expect(screen.queryByText("Tap the speaker to play the audio.")).toBeNull()

    speak.mockRestore()
    serverVoice.mockRestore()
  })
})
