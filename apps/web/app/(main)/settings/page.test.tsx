/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

// Synthetic profile — no real account data.
const api = vi.hoisted(() => ({
  getById: vi.fn(async () => ({
    displayName: "Sample Person",
    email: "sample.person@example.com",
    koreanLevel: "BEGINNER",
    studyRemindersEnabled: true,
    studyReminderHour: 7,
    hasProfileImage: false,
  })),
  updateDisplayName: vi.fn(async () => undefined),
}))

vi.mock("@/lib/api", () => ({
  userApi: {
    getById: api.getById,
    getProfileImageUrl: vi.fn(),
    updateDisplayName: api.updateDisplayName,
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

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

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

  it("saves a rename as the name only, once typing stops", async () => {
    render(<SettingsPage />)

    const field = await screen.findByLabelText("Display name")
    fireEvent.change(field, { target: { value: "New" } })
    fireEvent.change(field, { target: { value: "New Name" } })

    await waitFor(() => expect(api.updateDisplayName).toHaveBeenCalled(), { timeout: 3000 })
    expect(api.updateDisplayName).toHaveBeenCalledTimes(1)
    expect(api.updateDisplayName).toHaveBeenCalledWith("user-1", "New Name")
  })
})

// A failed load used to look like an empty profile. Typing a name into that
// blank form then saved the page's defaults over the real settings.
describe("Settings when the profile can't be loaded", () => {
  it("says so and hides everything that could save a default over real settings", async () => {
    api.getById.mockRejectedValueOnce(new Error("synthetic failure"))
    render(<SettingsPage />)

    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load your profile")
    expect(screen.queryByLabelText("Display name")).toBeNull()
    expect(screen.queryByRole("switch", { name: "Toggle daily study reminders" })).toBeNull()
    expect(screen.queryByRole("switch", { name: "Toggle holiday alerts" })).toBeNull()
  })

  it("keeps the links and Sign out, which don't need the profile", async () => {
    api.getById.mockRejectedValueOnce(new Error("synthetic failure"))
    render(<SettingsPage />)

    await screen.findByRole("alert")
    expect(screen.getByRole("button", { name: /Sign out/ })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Two-step verification/ })).toBeTruthy()
    expect(screen.getByRole("switch", { name: "Toggle browser notifications" })).toBeTruthy()
  })

  it("loads the profile with Try again", async () => {
    api.getById.mockRejectedValueOnce(new Error("synthetic failure"))
    render(<SettingsPage />)

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }))

    expect(await screen.findByDisplayValue("Sample Person")).toBeTruthy()
    expect((screen.getByLabelText("Remind me at") as HTMLSelectElement).value).toBe("7")
    expect(screen.queryByRole("alert")).toBeNull()
  })
})
