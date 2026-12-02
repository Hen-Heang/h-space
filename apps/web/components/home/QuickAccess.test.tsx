/** @vitest-environment jsdom */

import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { APP_FAVORITES_STORAGE_KEY } from "@/lib/apps-catalog"

import { QuickAccess } from "./QuickAccess"

const RECENTS_KEY = "hengo-recent-routes"

beforeEach(() => {
  localStorage.setItem(APP_FAVORITES_STORAGE_KEY, JSON.stringify(["h-vault"]))
})

afterEach(() => {
  cleanup()
  localStorage.removeItem(APP_FAVORITES_STORAGE_KEY)
  localStorage.removeItem(RECENTS_KEY)
})

function shortcutHrefs() {
  return within(screen.getByRole("list"))
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"))
}

describe("QuickAccess (Home shortcuts)", () => {
  it("leaves out pages Home already links to, such as Learning", () => {
    render(<QuickAccess />)
    expect(shortcutHrefs()).toEqual(["/vault"])
    expect(screen.getByRole("link", { name: /Browse apps/ }).getAttribute("href")).toBe("/apps")
  })

  it("lists recent destinations first and shows each destination once", () => {
    localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify(["today", "apps-luyra", "apps-vault", "learn"]),
    )
    render(<QuickAccess />)
    // Finance (recent), H-Vault (recent, not repeated as an app), no Learning.
    expect(shortcutHrefs()).toEqual(["/finance", "/vault"])
  })
})
