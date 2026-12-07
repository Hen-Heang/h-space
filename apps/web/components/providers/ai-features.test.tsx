/** @vitest-environment jsdom */

import { cleanup, render, renderHook, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AiFeaturesProvider, useAiEnabled } from "@/components/providers/ai-features"
import { SentenceChallenge } from "@/components/vocab/SentenceChallenge"

afterEach(cleanup)

describe("useAiEnabled", () => {
  it("is false without a provider, so AI buttons stay hidden by default", () => {
    const { result } = renderHook(() => useAiEnabled())
    expect(result.current).toBe(false)
  })

  it("follows the provider's value", () => {
    const { result } = renderHook(() => useAiEnabled(), {
      wrapper: ({ children }) => <AiFeaturesProvider enabled>{children}</AiFeaturesProvider>,
    })
    expect(result.current).toBe(true)
  })
})

describe("an AI-only control while AI is off", () => {
  function renderChallenge(aiEnabled: boolean) {
    const onGetChallenge = vi.fn()
    render(
      <AiFeaturesProvider enabled={aiEnabled}>
        <SentenceChallenge
          cardId="card-1"
          term="회의"
          onGetChallenge={onGetChallenge}
          onCheckSentence={vi.fn()}
        />
      </AiFeaturesProvider>,
    )
    return onGetChallenge
  }

  it("is not rendered at all", () => {
    renderChallenge(false)
    expect(screen.queryByRole("button", { name: /practice sentence/i })).toBeNull()
  })

  it("is rendered while AI is on", () => {
    renderChallenge(true)
    expect(screen.getByRole("button", { name: /practice sentence/i })).toBeTruthy()
  })
})
