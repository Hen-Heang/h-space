/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast: toastMock }))

import { ChatGptPracticeCard } from "./ChatGptPracticeCard"
import { KOREAN_WORKPLACE_PRACTICE_PROMPT } from "@/lib/korean-coach/chatgpt-prompt"

const writeText = vi.fn<(text: string) => Promise<void>>()

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined)
  toastMock.success.mockReset()
  toastMock.error.mockReset()
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  })
})

afterEach(cleanup)

function promptBox() {
  return screen.getByLabelText("Prompt") as HTMLTextAreaElement
}

describe("ChatGptPracticeCard", () => {
  it("shows the starter prompt for review before copying", () => {
    render(<ChatGptPracticeCard />)
    expect(screen.getByRole("heading", { name: "Practice in ChatGPT" })).toBeTruthy()
    expect(promptBox().value).toBe(KOREAN_WORKPLACE_PRACTICE_PROMPT)
    expect(screen.queryByRole("button", { name: /reset prompt/i })).toBeNull()
  })

  it("copies the edited text, not the original", async () => {
    render(<ChatGptPracticeCard />)
    fireEvent.change(promptBox(), { target: { value: "제 문장을 고쳐 주세요." } })
    fireEvent.click(screen.getByRole("button", { name: /copy prompt/i }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("제 문장을 고쳐 주세요."))
    expect(toastMock.success).toHaveBeenCalled()
  })

  it("restores the starter prompt after an edit", () => {
    render(<ChatGptPracticeCard />)
    fireEvent.change(promptBox(), { target: { value: "edited" } })
    fireEvent.click(screen.getByRole("button", { name: /reset prompt/i }))
    expect(promptBox().value).toBe(KOREAN_WORKPLACE_PRACTICE_PROMPT)
  })

  it("can't copy an empty prompt", () => {
    render(<ChatGptPracticeCard />)
    fireEvent.change(promptBox(), { target: { value: "   " } })
    const copy = screen.getByRole("button", { name: /copy prompt/i }) as HTMLButtonElement
    expect(copy.disabled).toBe(true)
  })

  it("says so when the clipboard is blocked", async () => {
    writeText.mockRejectedValueOnce(new Error("denied"))
    render(<ChatGptPracticeCard />)
    fireEvent.click(screen.getByRole("button", { name: /copy prompt/i }))
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled())
    expect(toastMock.success).not.toHaveBeenCalled()
  })

  it("opens ChatGPT in a new tab and points new words at Vocabulary", () => {
    render(<ChatGptPracticeCard />)
    const open = screen.getByRole("link", { name: /open chatgpt/i })
    expect(open.getAttribute("href")).toBe("https://chatgpt.com/")
    expect(open.getAttribute("target")).toBe("_blank")
    expect(open.getAttribute("rel")).toContain("noopener")
    expect(screen.getByRole("link", { name: "Vocabulary" }).getAttribute("href")).toBe("/vocab")
  })

  it("makes no network request", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    render(<ChatGptPracticeCard />)
    fireEvent.click(screen.getByRole("button", { name: /copy prompt/i }))
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })
})
