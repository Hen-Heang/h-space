/** @vitest-environment jsdom */

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

const lookup = vi.fn()
vi.mock("@/lib/api", () => ({
  vocabApi: { lookup: (...args: unknown[]) => lookup(...args) },
  getApiErrorMessage: (_e: unknown, fallback: string) => fallback,
}))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { AiFeaturesProvider } from "@/components/providers/ai-features"
import type { VocabItem } from "@/lib/types"
import { AddWordCard } from "./AddWordCard"

afterEach(() => {
  cleanup()
  lookup.mockReset()
})

function renderCard(aiEnabled: boolean) {
  const onAdd = vi.fn(
    async (data: { term: string; meaning: string }) =>
      ({
        id: "w1",
        ...data,
      }) as unknown as VocabItem,
  )
  const onUpdate = vi.fn(async () => {})
  render(
    <AiFeaturesProvider enabled={aiEnabled}>
      <AddWordCard categories={[]} onAdd={onAdd} onUpdate={onUpdate} />
    </AiFeaturesProvider>,
  )
  return { onAdd, onUpdate }
}

const save = () => screen.getByRole("button", { name: /Add to deck/ }) as HTMLButtonElement

describe("AddWordCard", () => {
  it("requires a meaning while AI is off, and never asks AI to fill it in", async () => {
    const { onAdd } = renderCard(false)
    expect(screen.queryByText(/Hengo can fill it in/)).toBeNull()
    expect(screen.getByPlaceholderText("Meaning (English) *")).toBeTruthy()

    fireEvent.change(screen.getByPlaceholderText("Term (한국어) *"), { target: { value: "회의" } })
    expect(save().disabled).toBe(true)

    fireEvent.change(screen.getByPlaceholderText("Meaning (English) *"), {
      target: { value: "meeting" },
    })
    expect(save().disabled).toBe(false)
    await act(async () => {
      fireEvent.click(save())
    })
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ term: "회의", meaning: "meeting" }),
    )
    expect(lookup).not.toHaveBeenCalled()
  })

  it("keeps the meaning optional and fills it in with AI while AI is on", async () => {
    lookup.mockResolvedValue({ definition: "meeting", example: null })
    const { onAdd, onUpdate } = renderCard(true)
    fireEvent.change(screen.getByPlaceholderText("Term (한국어) *"), { target: { value: "회의" } })
    expect(save().disabled).toBe(false)
    await act(async () => {
      fireEvent.click(save())
    })
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ term: "회의", meaning: "" }))
    expect(lookup).toHaveBeenCalledWith("회의")
    expect(onUpdate).toHaveBeenCalledWith("w1", expect.objectContaining({ meaning: "meeting" }))
  })
})
