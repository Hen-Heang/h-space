import { describe, expect, it } from "vitest"

import { isNotFoundError } from "./errors"

describe("isNotFoundError", () => {
  it("is true when the server says that there's no such row", () => {
    expect(isNotFoundError({ code: "PGRST116", message: "0 rows" })).toBe(true)
    // An id that isn't a uuid, as in a broken link.
    expect(isNotFoundError({ code: "22P02", message: "invalid input syntax" })).toBe(true)
  })

  it("is false when the read itself failed, so the row may still exist", () => {
    expect(isNotFoundError(new TypeError("Failed to fetch"))).toBe(false)
    expect(isNotFoundError({ code: "", message: "TypeError: Failed to fetch" })).toBe(false)
    expect(isNotFoundError({ code: "57014", message: "statement timeout" })).toBe(false)
    expect(isNotFoundError({ code: "PGRST301", message: "JWT expired" })).toBe(false)
    expect(isNotFoundError(null)).toBe(false)
  })
})
