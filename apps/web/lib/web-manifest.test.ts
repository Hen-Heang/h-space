import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

const manifest = JSON.parse(
  readFileSync(join(__dirname, "..", "public", "site.webmanifest"), "utf8"),
) as { id?: string; start_url: string; scope: string }

const ORIGIN = "https://app.example"
const url = (path: string) => new URL(path, ORIGIN).href

describe("site.webmanifest", () => {
  it("opens the installed app on Home, not on the public landing page", () => {
    expect(manifest.start_url).toBe("/home")
  })

  it("stays the same app for devices that installed it when start_url was /", () => {
    // Browsers tell apps apart by `id`, or by `start_url` when there is none.
    expect(url(manifest.id ?? manifest.start_url)).toBe(url("/"))
  })

  it("keeps every page inside the app's own window", () => {
    expect(url(manifest.scope)).toBe(url("/"))
  })
})
