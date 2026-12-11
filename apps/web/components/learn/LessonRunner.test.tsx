/** @vitest-environment jsdom */

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import type { LessonDetail } from "@/lib/types"

const complete = vi.fn(async (answers: Array<number | string>) => ({
  lessonId: "grammar-99",
  score: 0,
  total: 2,
  accuracy: 0,
  completed: false,
  results: [],
  answers,
}))

const lesson: LessonDetail = {
  id: "grammar-99",
  track: "grammar",
  order: 99,
  title: "Test lesson",
  subtitle: "s",
  level: "Beginner",
  estimatedMinutes: 1,
  completed: false,
  progress: 0,
  intro: "intro",
  cards: [{ hangul: "-기 전에", meaning: "before" }],
  exercises: [
    { id: "e1", type: "type-answer", prompt: "Type 안 먹어요", answer: "안 먹어요" },
    { id: "e2", type: "type-answer", prompt: "Type 기", answer: "기" },
  ],
}

vi.mock("@/hooks/useFoundations", () => ({
  useFoundationsLesson: () => ({ lesson, loading: false, error: null, complete }),
}))

import { LessonRunner } from "./LessonRunner"

afterEach(() => {
  cleanup()
  complete.mockClear()
})

function startPractice() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonRunner lessonId="grammar-99" />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole("button", { name: /practice|start/i }))
}

function typeAndCheck(value: string) {
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value } })
  fireEvent.keyDown(screen.getByLabelText("Your answer"), { key: "Enter" })
}

describe("LessonRunner typed answers", () => {
  it("accepts a spacing variant and moves focus to Next", () => {
    startPractice()
    typeAndCheck("안먹어요")
    expect(screen.getByText("Correct!")).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Next/ }))
  })

  it("shows your answer next to the correct one, and a retry never changes the score", async () => {
    startPractice()
    typeAndCheck("안 먹어요")
    fireEvent.click(screen.getByRole("button", { name: /^Next/ }))

    typeAndCheck("고")
    expect(screen.getByText("Not quite.")).toBeTruthy()
    expect(screen.getByText("Your answer")).toBeTruthy()
    expect(screen.getByText("고")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Try again/ }))
    typeAndCheck("기")
    expect(screen.getByText("Correct! Your first try still counts as missed.")).toBeTruthy()

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Finish/ }))
    })
    // The first attempt ("고") is what gets scored, not the retry.
    expect(complete).toHaveBeenCalledWith(["안 먹어요", "고"])
  })
})
