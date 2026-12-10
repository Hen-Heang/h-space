import { stringToBase64URL } from "@supabase/ssr"
import { describe, expect, it } from "vitest"
import { readSessionCookie } from "./session-cookie"

const session = { access_token: "a", user: { id: "u", email: "é@example.com" } }
const encoded = "base64-" + stringToBase64URL(JSON.stringify(session))

describe("readSessionCookie", () => {
  it("reads a single base64url cookie", () => {
    expect(readSessionCookie(`x=1; koriai-auth=${encoded}`, "koriai-auth")).toEqual(session)
  })
  it("joins chunks in order", () => {
    const mid = Math.floor(encoded.length / 2)
    const header = `koriai-auth.1=${encoded.slice(mid)}; koriai-auth.0=${encoded.slice(0, mid)}`
    expect(readSessionCookie(header, "koriai-auth")).toEqual(session)
  })
  it("reads a raw JSON value", () => {
    expect(
      readSessionCookie(
        `koriai-auth=${encodeURIComponent(JSON.stringify(session))}`,
        "koriai-auth",
      ),
    ).toEqual(session)
  })
  it("returns null when absent or malformed", () => {
    expect(readSessionCookie("", "koriai-auth")).toBeNull()
    expect(readSessionCookie("koriai-auth=base64-!!!", "koriai-auth")).toBeNull()
  })
})
