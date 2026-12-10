// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const { search } = vi.hoisted(() => ({ search: { value: "" } }))

vi.mock("next/navigation", () => ({
  usePathname: () => "/korean-coach",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search.value),
}))
vi.mock("@/components/layout/WorkspaceTabs", () => ({ WorkspaceTabs: () => null }))
vi.mock("@/components/speak/CoachSection", () => ({ CoachSection: () => <p>coach section</p> }))
vi.mock("@/components/speak/ExamPrep", () => ({ ExamPrep: () => <p>exam section</p> }))
vi.mock("@/components/speak/ListeningLessons", () => ({
  ListeningLessons: () => <p>listening lessons</p>,
}))
vi.mock("@/components/speak/ListeningDrill", () => ({
  ListeningDrill: () => <p>listening drill</p>,
}))
vi.mock("@/components/speak/VoiceScenarios", () => ({
  VoiceScenarios: () => <p>voice scenarios</p>,
}))
vi.mock("@/components/speak/RoleplayScenarios", () => ({
  RoleplayScenarios: () => <p>roleplay scenarios</p>,
}))

import { AiFeaturesProvider } from "@/components/providers/ai-features"
import SpeakPage from "./page"

function renderSpeak(query: string, aiEnabled: boolean) {
  search.value = query
  return render(
    <AiFeaturesProvider enabled={aiEnabled}>
      <SpeakPage />
    </AiFeaturesProvider>,
  )
}

afterEach(cleanup)

describe("Learning › Speak", () => {
  it("offers every section while AI is on, and shows the one in the URL", () => {
    renderSpeak("section=scenarios", true)
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Coach",
      "Listening",
      "Scenarios",
      "Exam Prep",
    ])
    expect(screen.getByText("voice scenarios")).toBeTruthy()
    expect(screen.getByText("roleplay scenarios")).toBeTruthy()
    expect(screen.queryByRole("note")).toBeNull()
  })

  it("opens the sentence drill from ?part=drill", () => {
    renderSpeak("section=listening&part=drill", true)
    expect(screen.getByText("listening drill")).toBeTruthy()
    expect(screen.queryByText("listening lessons")).toBeNull()
  })

  it("shows one neutral note and no AI section while AI is off", () => {
    renderSpeak("section=listening", false)
    expect(screen.getAllByRole("note")).toHaveLength(1)
    expect(screen.queryByText("listening lessons")).toBeNull()
    expect(screen.queryByText(/AI features are turned off/i)).toBeNull()
    // Only the current section and the non-AI Exam Prep are offered.
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Listening", "Exam Prep"])
  })

  it("keeps Exam Prep usable while AI is off", () => {
    renderSpeak("section=exam", false)
    expect(screen.getByText("exam section")).toBeTruthy()
    // Exam Prep is the only section left, so there is no switcher to show.
    expect(screen.queryByRole("tab")).toBeNull()
  })
})
