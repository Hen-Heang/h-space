// Payload tests for the profile writes.
//
// SAFETY: `@/lib/supabase` is replaced by an in-memory fake before the module
// under test is imported, so nothing here can reach a live project. All values
// are made up.

import { beforeEach, describe, expect, it, vi } from "vitest"

const db = vi.hoisted(() => ({
  row: {} as Record<string, unknown>,
  failNext: null as { message: string } | null,
}))

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => ({
      // The database's own rule: an upsert writes the columns it is sent,
      // `null` included, and leaves the others alone.
      upsert: async (payload: Record<string, unknown>) => {
        if (table !== "kori_profiles") throw new Error(`Unexpected table ${table}`)
        const error = db.failNext
        db.failNext = null
        if (!error) db.row = { ...db.row, ...payload }
        return { error }
      },
    }),
  },
}))
vi.mock("@/lib/auth-store", () => ({
  getUserEmail: () => "sample.person@example.com",
  requireUserId: () => "user-1",
}))
vi.mock("./skills", () => ({ skillsApi: { getMastery: vi.fn(async () => []) } }))

const { userApi } = await import("./user")

const storedProfile = () => ({
  id: "user-1",
  display_name: "Sample Person",
  korean_level: "INTERMEDIATE",
  country: "Sampleland",
  native_language: "English",
  occupation: "Developer",
  years_of_experience: 4,
  learning_goal: "Talk with teammates",
  study_reminders_enabled: true,
  study_reminder_hour: 7,
})

beforeEach(() => {
  db.row = storedProfile()
  db.failNext = null
})

describe("userApi.updateDisplayName", () => {
  it("changes the name and nothing else in the profile", async () => {
    await userApi.updateDisplayName("user-1", "New Name")
    expect(db.row).toEqual({ ...storedProfile(), display_name: "New Name" })
  })

  it("creates the row for an account that has no profile yet", async () => {
    db.row = {}
    await userApi.updateDisplayName("user-1", "New Name")
    expect(db.row).toEqual({ id: "user-1", display_name: "New Name" })
  })

  it("reports a failed save and leaves the profile as it was", async () => {
    db.failNext = { message: "synthetic failure" }
    await expect(userApi.updateDisplayName("user-1", "New Name")).rejects.toEqual({
      message: "synthetic failure",
    })
    expect(db.row).toEqual(storedProfile())
  })
})

describe("userApi.completeOnboarding", () => {
  it("sets the level and goal without touching the rest of the profile", async () => {
    await userApi.completeOnboarding("user-1", {
      koreanLevel: "ADVANCED",
      learningGoal: "Read the news",
    })
    expect(db.row).toEqual({
      ...storedProfile(),
      korean_level: "ADVANCED",
      learning_goal: "Read the news",
    })
  })
})
