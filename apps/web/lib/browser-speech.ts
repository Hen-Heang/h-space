// The browser's own text-to-speech (Web Speech API), used when the OpenAI
// voice route (/api/ai/tts) is unavailable — it is off unless
// AI_FEATURES_ENABLED is set (SEC-01A). Free, on-device, and no text leaves
// the browser. Voice quality depends on the OS: most phones and desktops ship
// a Korean voice; without one, the browser picks its default.

import { SPEECH_AUDIO_START_EVENT, registerSpeechStop, stopSpeechAudio } from "@/lib/speech-audio"

const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힯]/

/** "ko-KR" when the text contains Hangul; otherwise the browser's default language. */
export function browserSpeechLang(text: string): string | undefined {
  return HANGUL.test(text) ? "ko-KR" : undefined
}

export function canSpeakInBrowser(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function"
  )
}

interface SpeakInBrowserOptions {
  /** Playback speed; 1 is normal. Clamped to the range browsers accept. */
  rate?: number
  /** Called once when speech ends, fails, or is stopped. */
  onEnd?: () => void
}

/**
 * Speaks `text` with the browser's voice. Stops any other speech audio first
 * and registers with lib/speech-audio so opening the microphone stops it.
 * Returns a stop function, or null when the browser can't speak.
 */
export function speakInBrowser(
  text: string,
  { rate = 1, onEnd }: SpeakInBrowserOptions = {},
): (() => void) | null {
  if (!canSpeakInBrowser() || !text.trim()) return null

  stopSpeechAudio()
  window.dispatchEvent(new Event(SPEECH_AUDIO_START_EVENT))

  const synth = window.speechSynthesis
  synth.cancel()

  const utterance = new window.SpeechSynthesisUtterance(text)
  const lang = browserSpeechLang(text)
  if (lang) {
    utterance.lang = lang
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("ko"))
    if (voice) utterance.voice = voice
  }
  utterance.rate = Math.min(Math.max(rate, 0.1), 10)

  let done = false
  let unregister = () => {}
  const finish = () => {
    if (done) return
    done = true
    unregister()
    onEnd?.()
  }
  utterance.onend = finish
  utterance.onerror = finish

  const stop = () => {
    if (done) return
    synth.cancel()
    finish()
  }
  unregister = registerSpeechStop(stop)
  synth.speak(utterance)
  return stop
}
