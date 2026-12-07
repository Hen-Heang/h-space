/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { InboxItem } from "@/lib/inbox"

// Synthetic inbox item only.
const api = vi.hoisted(() => ({
  convertToTask: vi.fn(async () => ({ id: "task-1" })),
}))

vi.mock("@/lib/api", () => ({ inboxApi: { convertToTask: api.convertToTask } }))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-a" }))

const { useInboxMutations } = await import("./useInbox")

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useInboxMutations(), { wrapper })
  return { ...hook, queryClient, invalidate }
}

const item = (goalId: string | null): InboxItem =>
  ({
    id: "inbox-1",
    title: "Synthetic capture",
    content: "Synthetic capture",
    itemType: "idea",
    tags: [],
    goalId,
    status: "inbox",
  }) as unknown as InboxItem

const invalidatedKeys = (invalidate: ReturnType<typeof vi.spyOn>) =>
  invalidate.mock.calls.map(([filters]: unknown[]) => (filters as { queryKey: unknown[] }).queryKey)

beforeEach(() => vi.clearAllMocks())

describe("useInboxMutations.convertToTask (B2: the new task shows up at once)", () => {
  it("refreshes Today, Calendar and the goals list after converting", async () => {
    const { result, invalidate } = setup()

    await act(() =>
      result.current.convertToTask.mutateAsync({ item: item(null), date: "2026-12-07" }),
    )

    const keys = invalidatedKeys(invalidate)
    expect(keys).toContainEqual(["tasks"])
    expect(keys).toContainEqual(["calendar-tasks"])
    expect(keys).toContainEqual(["goals"])
    // The source item stays, marked processed — its list and detail refresh too.
    expect(keys).toContainEqual(["inbox", "user-a"])
    expect(keys).toContainEqual(["inbox-item", "inbox-1"])
  })

  it("also refreshes the linked goal's page when the item has a goal", async () => {
    const { result, invalidate } = setup()

    await act(() =>
      result.current.convertToTask.mutateAsync({ item: item("g1"), date: "2026-12-07" }),
    )

    expect(invalidatedKeys(invalidate)).toContainEqual(["goal", "g1"])
  })

  it("refreshes the cached Today list so the task appears without a reload", async () => {
    const { result, queryClient } = setup()
    queryClient.setQueryData(["tasks", "today", "user-a"], [])

    await act(() =>
      result.current.convertToTask.mutateAsync({ item: item(null), date: "2026-12-07" }),
    )

    expect(queryClient.getQueryState(["tasks", "today", "user-a"])?.isInvalidated).toBe(true)
  })
})
