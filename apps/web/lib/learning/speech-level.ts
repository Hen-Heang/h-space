// The speech level of a Korean example sentence, read from its ending, for a
// small label on lesson examples. Only the two levels a learner meets first
// are named: polite (해요체, ends in 요) and formal (합니다체, -ㅂ/습니다,
// -ㅂ/습니까, -십시오). Anything else — casual speech, fragments, mixed
// levels — gets no label rather than a guess.

export type SpeechLevel = "polite" | "formal"

export const SPEECH_LEVEL_LABEL: Record<SpeechLevel, string> = {
  polite: "Polite",
  formal: "Formal",
}

export const SPEECH_LEVEL_HINT: Record<SpeechLevel, string> = {
  polite: "Polite (해요체): everyday polite speech with people you don't know well",
  formal: "Formal (합니다체): announcements, presentations, the news and formal work talk",
}

const JONGSEONG_BIEUP = 17 // ㅂ as a final consonant

function hasFinalBieup(syllable: string | undefined): boolean {
  if (!syllable) return false
  const code = syllable.charCodeAt(0) - 0xac00
  return code >= 0 && code < 11172 && code % 28 === JONGSEONG_BIEUP
}

function levelOfSentence(sentence: string): SpeechLevel | undefined {
  const text = sentence.replace(/[\s"'“”‘’)\]…~.!?]+$/u, "")
  if (!text) return undefined
  const chars = [...text]
  const last = chars.at(-1)
  if (last === "요" || last === "죠") return "polite"
  const lastTwo = chars.slice(-2).join("")
  if ((lastTwo === "니다" || lastTwo === "니까") && hasFinalBieup(chars.at(-3))) return "formal"
  if (text.endsWith("십시오")) return "formal"
  return undefined
}

/** The level every sentence of `example` shares, or undefined. */
export function speechLevelOf(example: string | undefined): SpeechLevel | undefined {
  if (!example) return undefined
  const sentences = example
    .split(/(?<=[.!?])\s+|\n+/u)
    .map((s) => s.trim())
    .filter((s) => /[가-힣]/u.test(s))
  if (sentences.length === 0) return undefined
  const levels = new Set(sentences.map(levelOfSentence))
  if (levels.size !== 1) return undefined
  return [...levels][0]
}
