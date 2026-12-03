/** @vitest-environment jsdom */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { browserSpeechLang, canSpeakInBrowser, speakInBrowser } from "./browser-speech"
import { SPEECH_AUDIO_START_EVENT, stopSpeechAudio } from "./speech-audio"

class FakeUtterance {
  text: string
  lang = ""
  rate = 1
  voice: { lang: string } | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

function installSpeech(voices: Array<{ lang: string }> = [{ lang: "ko-KR" }]) {
  const spoken: FakeUtterance[] = []
  const synth = {
    speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
    // Real browsers fire `error` on the current utterance when cancelled.
    cancel: vi.fn(() => spoken.at(-1)?.onerror?.()),
    getVoices: vi.fn(() => voices),
  }
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true })
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: FakeUtterance,
    configurable: true,
  })
  return { synth, spoken }
}

function removeSpeech() {
  // @ts-expect-error -- test cleanup of an optional browser API
  delete window.speechSynthesis
  // @ts-expect-error -- test cleanup of an optional browser API
  delete window.SpeechSynthesisUtterance
}

describe("browserSpeechLang", () => {
  it("uses Korean for Hangul text and the default otherwise", () => {
    expect(browserSpeechLang("안녕하세요")).toBe("ko-KR")
    expect(browserSpeechLang("회의 at 3pm")).toBe("ko-KR")
    expect(browserSpeechLang("Good morning")).toBeUndefined()
  })
})

describe("speakInBrowser", () => {
  beforeEach(() => removeSpeech())
  afterEach(() => removeSpeech())

  it("returns null when the browser has no speech synthesis", () => {
    expect(canSpeakInBrowser()).toBe(false)
    expect(speakInBrowser("안녕하세요")).toBeNull()
  })

  it("returns null for empty text", () => {
    installSpeech()
    expect(speakInBrowser("   ")).toBeNull()
  })

  it("speaks Korean with a Korean voice and the given rate, then calls onEnd once", () => {
    const { synth, spoken } = installSpeech([{ lang: "en-US" }, { lang: "ko-KR" }])
    const onEnd = vi.fn()
    const started = vi.fn()
    window.addEventListener(SPEECH_AUDIO_START_EVENT, started)

    const stop = speakInBrowser("안녕하세요", { rate: 0.8, onEnd })

    expect(stop).toBeTypeOf("function")
    expect(started).toHaveBeenCalledTimes(1)
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(spoken[0]).toMatchObject({ text: "안녕하세요", lang: "ko-KR", rate: 0.8 })
    expect(spoken[0].voice).toEqual({ lang: "ko-KR" })

    spoken[0].onend?.()
    spoken[0].onend?.()
    expect(onEnd).toHaveBeenCalledTimes(1)
    window.removeEventListener(SPEECH_AUDIO_START_EVENT, started)
  })

  it("clamps the rate to what browsers accept", () => {
    const { spoken } = installSpeech()
    speakInBrowser("네", { rate: 0 })
    expect(spoken[0].rate).toBe(0.1)
  })

  it("is stopped by stopSpeechAudio, as when the microphone opens", () => {
    const { synth } = installSpeech()
    const onEnd = vi.fn()
    speakInBrowser("잠시만요", { onEnd })
    synth.cancel.mockClear()

    stopSpeechAudio()

    expect(synth.cancel).toHaveBeenCalledTimes(1)
    expect(onEnd).toHaveBeenCalledTimes(1)
    // Already stopped: a second call has nothing left to stop.
    stopSpeechAudio()
    expect(synth.cancel).toHaveBeenCalledTimes(1)
  })

  it("its stop function ends playback once", () => {
    const { synth } = installSpeech()
    const onEnd = vi.fn()
    const stop = speakInBrowser("감사합니다", { onEnd })!
    synth.cancel.mockClear()

    stop()
    stop()

    expect(synth.cancel).toHaveBeenCalledTimes(1)
    expect(onEnd).toHaveBeenCalledTimes(1)
  })
})
