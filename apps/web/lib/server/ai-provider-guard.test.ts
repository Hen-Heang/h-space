// SEC-01A regression guard (the web counterpart of h-space-api's SEC-01A
// ArchUnit test). Fails when a model-provider call appears outside the files
// below, or when one of those files loses its AI_FEATURES_ENABLED check. A new
// provider call site must be added here on purpose, with its switch check.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = join(__dirname, "..", "..")

const PROVIDER_PATTERNS: [string, RegExp][] = [
  ["OpenAI API URL", /api\.openai\.com/],
  ["@ai-sdk/openai import", /from\s+["']@ai-sdk\/openai["']/],
  ["Anthropic SDK import", /from\s+["']@anthropic-ai\/sdk["']/],
  ["Google AI SDK import", /from\s+["']@(ai-sdk\/google|google\/generative-ai|google\/genai)["']/],
  ["other AI SDK provider import", /from\s+["']@ai-sdk\/(anthropic|mistral|groq|cohere|xai)["']/],
]

// Server files allowed to reach a provider; each must check the switch.
const GUARDED_SERVER_FILES = [
  "lib/server/ai.ts", // aiModel() -> assertAiEnabled()
  "lib/server/korean-coach/feedback.ts", // builds its own OpenAI model
  "lib/server/korean-coach/speech.ts",
  "lib/server/korean-coach/transcription.ts",
  "app/api/ai/tts/route.ts",
  "app/api/ai/realtime/session/route.ts", // mints the browser's short-lived key
]

// Allowed without a switch check, and why.
const EXEMPT_FILES: Record<string, string> = {
  // Browser half of realtime voice: it can only use a key minted by
  // app/api/ai/realtime/session, which refuses while AI is off.
  "hooks/useRealtimeVoice.ts": "uses a short-lived key from the guarded session route",
  // Content-Security-Policy allowlist entry, not a call.
  "lib/csp.ts": "CSP connect-src entry",
}

const SKIP_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "dev-learning-notes",
  "goalmap",
  "public",
])

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full))
    else if (/\.(ts|tsx|js|mjs)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) out.push(full)
  }
  return out
}

const rel = (file: string) => relative(ROOT, file).split(sep).join("/")

describe("SEC-01A provider-call guard", () => {
  const files = sourceFiles(ROOT)
  const callers = files.filter((file) => {
    const text = readFileSync(file, "utf8")
    return PROVIDER_PATTERNS.some(([, pattern]) => pattern.test(text))
  })

  it("finds the known provider call sites (the scan works)", () => {
    expect(callers.map(rel)).toEqual(expect.arrayContaining(GUARDED_SERVER_FILES))
  })

  it("has no provider call outside the reviewed list", () => {
    const allowed = new Set([...GUARDED_SERVER_FILES, ...Object.keys(EXEMPT_FILES)])
    const unexpected = callers.map(rel).filter((file) => !allowed.has(file))
    expect(
      unexpected,
      "new model-provider call site: add an AI_FEATURES_ENABLED check and list it here",
    ).toEqual([])
  })

  it.each(GUARDED_SERVER_FILES)("%s checks the AI switch", (file) => {
    const text = readFileSync(join(ROOT, file), "utf8")
    expect(text).toMatch(/\b(isAiEnabled|assertAiEnabled)\(\)/)
  })

  it("reads OPENAI_API_KEY only in guarded files", () => {
    const readers = files
      .filter((file) => /process\.env\.OPENAI_API_KEY/.test(readFileSync(file, "utf8")))
      .map(rel)
    expect(readers.filter((file) => !GUARDED_SERVER_FILES.includes(file))).toEqual([])
  })
})
