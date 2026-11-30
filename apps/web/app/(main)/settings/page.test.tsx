/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// Synthetic profile — no real account data.
const api = vi.hoisted(() => ({
  getById: vi.fn(async () => ({
    displayName: "Sample Person",
    email: "sample.person@example.com",
    koreanLevel: "BEGINNER",
    hasProfileImage: false,
  })),
}))

vi.mock("@/lib/api", () => ({
  userApi: {
    getById: api.getById,
    getProfileImageUrl: vi.fn(),
    updateProfile: vi.fn(),
    updateStudyReminders: vi.fn(),
    updateHolidayAlerts: vi.fn(),
    uploadProfileImage: vi.fn(),
  },
  authApi: { logout: vi.fn() },
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-1" }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }))
vi.mock("@/hooks/usePush", () => ({
  usePush: () => ({ supported: false, permission: "default", subscribed: false }),
}))
vi.mock("@/hooks/useProfileImage", () => ({ refreshProfileImage: vi.fn() }))

import SettingsPage from "./page"

afterEach(cleanup)

describe("Settings profile fields", () => {
  it("names the display-name field by its visible label", async () => {
    render(<SettingsPage />)

    const field = await screen.findByLabelText("Display name")
    expect(field.tagName).toBe("INPUT")
    expect(await screen.findByDisplayValue("Sample Person")).toBe(field)
  })

  it("groups the read-only email under its caption instead of an orphan label", async () => {
    render(<SettingsPage />)

    const group = await screen.findByRole("group", { name: "Email address" })
    expect(group.textContent).toContain("sample.person@example.com")
    expect(document.querySelectorAll("label:not([for])")).toHaveLength(0)
  })
})
