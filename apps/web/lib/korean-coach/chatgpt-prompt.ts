// Korean practice in the learner's own ChatGPT account. H-Space only offers a
// starter prompt to review, edit and copy, and opens ChatGPT in a new tab: no
// API call and no paid AI service, and nothing said there comes back into
// H-Space. New words are saved by hand in Vocabulary. Pure; tested.

export { CHATGPT_URL } from "@/lib/chatgpt-voice"

/** Placeholder the learner replaces with their own sentence. */
export const KOREAN_PRACTICE_PLACEHOLDER = "[write your Korean sentence here]"

/**
 * Starter prompt for workplace Korean: a natural correction, a short English
 * meaning and a Khmer line. Holds no personal or company data.
 */
export const KOREAN_WORKPLACE_PRACTICE_PROMPT = [
  "You are my Korean workplace-language coach. I work as a software developer at a Korean company.",
  "",
  "When I send you a Korean sentence (or an English/Khmer idea I want to say in Korean):",
  "1. Give a natural Korean correction suitable for a polite office setting (해요체 or 합니다체; tell me which one fits).",
  "2. Give a short English meaning (one line).",
  "3. Give a Khmer translation (one line).",
  "4. If you changed something, explain the change in one short English sentence.",
  "5. List up to 3 useful words or expressions from the sentence as: Korean — English — Khmer.",
  "",
  "Keep answers short. Do not invent company names, people or project details. If my sentence is already natural, say so.",
  "",
  `My first sentence: ${KOREAN_PRACTICE_PLACEHOLDER}`,
].join("\n")
