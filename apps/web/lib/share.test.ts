import { describe, expect, it, vi } from "vitest"

import { absoluteUrl, shareOrCopy, shareText } from "@/lib/share"

const ORIGIN = "https://app.example"
const content = { title: "  Write the import screen ", url: "/goals/g1?task=t1" }

describe("shareOrCopy", () => {
  it("uses the system share sheet when there is one", async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const writeText = vi.fn()
    expect(await shareOrCopy(content, { share, clipboard: { writeText } }, ORIGIN)).toBe("shared")
    expect(share).toHaveBeenCalledWith({
      title: "Write the import screen",
      url: "https://app.example/goals/g1?task=t1",
    })
    expect(writeText).not.toHaveBeenCalled()
  })

  it("copies the title and link when there is no share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    expect(await shareOrCopy(content, { clipboard: { writeText } }, ORIGIN)).toBe("copied")
    expect(writeText).toHaveBeenCalledWith(
      "Write the import screen\nhttps://app.example/goals/g1?task=t1",
    )
  })

  it("does not copy behind the user's back when they dismiss the sheet", async () => {
    const share = vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" }))
    const writeText = vi.fn()
    expect(await shareOrCopy(content, { share, clipboard: { writeText } }, ORIGIN)).toBe(
      "cancelled",
    )
    expect(writeText).not.toHaveBeenCalled()
  })

  it("falls back to the clipboard when sharing fails for another reason", async () => {
    const share = vi.fn().mockRejectedValue(new Error("NotAllowedError"))
    const writeText = vi.fn().mockResolvedValue(undefined)
    expect(await shareOrCopy(content, { share, clipboard: { writeText } }, ORIGIN)).toBe("copied")
  })

  it("reports when nothing is available, and never shares an empty title", async () => {
    expect(await shareOrCopy(content, {}, ORIGIN)).toBe("unavailable")
    expect(await shareOrCopy(content, undefined, ORIGIN)).toBe("unavailable")
    const share = vi.fn()
    expect(await shareOrCopy({ title: "  " }, { share }, ORIGIN)).toBe("unavailable")
    expect(share).not.toHaveBeenCalled()
    const writeText = vi.fn().mockRejectedValue(new Error("denied"))
    expect(await shareOrCopy(content, { clipboard: { writeText } }, ORIGIN)).toBe("unavailable")
  })
})

describe("share text", () => {
  it("is the title alone when there is no link", () => {
    expect(shareText({ title: " Buy milk " })).toBe("Buy milk")
  })

  it("keeps an absolute link and makes a path absolute", () => {
    expect(absoluteUrl("https://x.example/a", ORIGIN)).toBe("https://x.example/a")
    expect(absoluteUrl("goals/g1", `${ORIGIN}/`)).toBe("https://app.example/goals/g1")
    expect(absoluteUrl(undefined, ORIGIN)).toBeUndefined()
  })
})
