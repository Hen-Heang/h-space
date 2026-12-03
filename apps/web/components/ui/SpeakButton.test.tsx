/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  speak: vi.fn<(text: string, voice?: string, options?: object) => Promise<string>>(),
  speakInBrowser: vi.fn(),
}))

vi.mock("@/lib/api", () => ({ ttsApi: { speak: mocks.speak } }))
vi.mock("@/lib/browser-speech", () => ({ speakInBrowser: mocks.speakInBrowser }))

import { SpeakButton } from "./SpeakButton"

describe("SpeakButton", () => {
  beforeEach(() => {
    mocks.speak.mockReset()
    mocks.speakInBrowser.mockReset()
  })
  afterEach(() => cleanup())

  it("falls back to the browser voice when the TTS route fails", async () => {
    mocks.speak.mockRejectedValue(new Error("AI features are turned off"))
    let finish: (() => void) | undefined
    mocks.speakInBrowser.mockImplementation((_text: string, opts: { onEnd: () => void }) => {
      finish = opts.onEnd
      return vi.fn()
    })

    // Unique text per test: the component caches audio URLs per session.
    render(<SpeakButton text="회의 시작합시다" playbackRate={0.9} />)
    const button = screen.getByRole("button", { name: "Listen to pronunciation" })
    fireEvent.click(button)

    await waitFor(() => expect(mocks.speakInBrowser).toHaveBeenCalledTimes(1))
    expect(mocks.speakInBrowser).toHaveBeenCalledWith(
      "회의 시작합시다",
      expect.objectContaining({ rate: 0.9 }),
    )
    // Playing: disabled until the browser voice finishes.
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(true))

    finish?.()
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  })

  it("stays usable when the browser can't speak either", async () => {
    mocks.speak.mockRejectedValue(new Error("offline"))
    mocks.speakInBrowser.mockReturnValue(null)

    render(<SpeakButton text="보고서 보내드렸습니다" />)
    const button = screen.getByRole("button", { name: "Listen to pronunciation" })
    fireEvent.click(button)

    await waitFor(() => expect(mocks.speakInBrowser).toHaveBeenCalledTimes(1))
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  })

  it("uses the TTS audio and not the browser voice when the route works", async () => {
    mocks.speak.mockResolvedValue("blob:tts-audio")
    const play = vi.spyOn(window.HTMLMediaElement.prototype, "play").mockResolvedValue()

    render(<SpeakButton text="확인했습니다" />)
    fireEvent.click(screen.getByRole("button", { name: "Listen to pronunciation" }))

    await waitFor(() => expect(play).toHaveBeenCalledTimes(1))
    expect(mocks.speakInBrowser).not.toHaveBeenCalled()
    play.mockRestore()
  })
})
