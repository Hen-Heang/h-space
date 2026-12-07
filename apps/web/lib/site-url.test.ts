import { describe, expect, it } from "vitest"
import { resolveSiteUrl, siteUrl } from "./site-url"

describe("resolveSiteUrl", () => {
  it("defaults to the canonical origin when unset or blank", () => {
    expect(resolveSiteUrl(undefined)).toBe("https://hengo.henheang.site")
    expect(resolveSiteUrl("  ")).toBe("https://hengo.henheang.site")
  })

  it("keeps only the origin of a valid override", () => {
    expect(resolveSiteUrl("https://preview.example.com/")).toBe("https://preview.example.com")
    expect(resolveSiteUrl("http://localhost:3000/some/path")).toBe("http://localhost:3000")
  })

  it("falls back on a malformed or non-http override", () => {
    expect(resolveSiteUrl("not a url")).toBe("https://hengo.henheang.site")
    expect(resolveSiteUrl("javascript:alert(1)")).toBe("https://hengo.henheang.site")
  })
})

describe("siteUrl", () => {
  it("builds absolute links with or without a leading slash", () => {
    expect(siteUrl("/inbox")).toMatch(/^https?:\/\/[^/]+\/inbox$/)
    expect(siteUrl("inbox")).toBe(siteUrl("/inbox"))
  })
})
