import { describe, expect, it } from "vitest"

import {
  CHATGPT_URL,
  KOREAN_PRACTICE_PLACEHOLDER,
  KOREAN_WORKPLACE_PRACTICE_PROMPT,
} from "./chatgpt-prompt"

describe("KOREAN_WORKPLACE_PRACTICE_PROMPT", () => {
  it("asks for a natural correction, an English meaning and a Khmer line", () => {
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT).toContain("natural Korean correction")
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT).toContain("short English meaning")
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT).toContain("Khmer translation")
  })

  it("is about polite workplace Korean", () => {
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT).toContain("workplace-language coach")
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT).toContain("해요체 or 합니다체")
  })

  it("tells the assistant not to invent company or people details", () => {
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT).toContain(
      "Do not invent company names, people or project details",
    )
  })

  it("ends with a placeholder for the learner's own sentence", () => {
    expect(KOREAN_WORKPLACE_PRACTICE_PROMPT.trimEnd().endsWith(KOREAN_PRACTICE_PLACEHOLDER)).toBe(
      true,
    )
  })

  it("links to ChatGPT over HTTPS", () => {
    expect(CHATGPT_URL).toBe("https://chatgpt.com/")
  })
})
