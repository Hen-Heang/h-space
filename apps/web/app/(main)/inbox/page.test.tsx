/** @vitest-environment jsdom */

import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { InboxListParams } from "@/lib/api"
import type { InboxItem, InboxItemInput } from "@/lib/inbox"

// A small inbox in memory. Synthetic items only.
const store = vi.hoisted(() => ({ items: [] as unknown[] }))
const items = () => store.items as InboxItem[]

const api = vi.hoisted(() => ({
  create: vi.fn<(input: InboxItemInput) => Promise<InboxItem>>(),
}))
const auth = vi.hoisted(() => ({ userId: "user-0" }))

vi.mock("@/lib/api", () => ({
  inboxApi: {
    create: api.create,
    list: async ({ status, itemType }: InboxListParams = {}) =>
      items().filter(
        (item) =>
          (!status || status === "all" || item.status === status) &&
          (!itemType || itemType === "all" || item.itemType === itemType),
      ),
  },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => auth.userId }))
vi.mock("@/hooks/useSessionTimer", () => ({ useSessionTimer: () => {} }))
vi.mock("@/components/goals/hub/GoalsHubNav", () => ({ GoalsHubNav: () => null }))
vi.mock("@/components/reminders/ReminderButton", () => ({ ReminderButton: () => null }))
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const { toast } = await import("sonner")
const { default: InboxPage } = await import("./page")

function item(id: string, content: string, extra: Partial<InboxItem> = {}): InboxItem {
  const now = new Date().toISOString()
  return {
    id,
    title: null,
    content,
    itemType: "idea",
    tags: [],
    capturedAt: now,
    eventAt: null,
    goalId: null,
    status: "inbox",
    source: "manual",
    pinned: false,
    convertedToType: null,
    convertedToId: null,
    createdAt: now,
    updatedAt: now,
    ...extra,
  }
}

const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Add to your inbox" })
const addButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Add" })
const write = (text: string) => fireEvent.change(field(), { target: { value: text } })
const press = (init: object = {}) => fireEvent.keyDown(field(), { key: "Enter", ...init })
/** Opens a Radix select by keyboard and picks an option. */
function choose(select: string, option: string) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: select }), { key: "Enter" })
  fireEvent.keyDown(screen.getByRole("option", { name: option }), { key: "Enter" })
}

async function openInbox(saved: InboxItem[] = []) {
  store.items = saved
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <InboxPage />
    </QueryClientProvider>,
  )
  await screen.findByText(saved[0]?.content ?? "Your Inbox is empty")
}

let tests = 0
beforeEach(() => {
  vi.clearAllMocks()
  // Unsent text belongs to one user, so every test starts with an empty field.
  auth.userId = `user-${++tests}`
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.hasPointerCapture ??= () => false
  api.create.mockImplementation(async (input) => {
    const saved = item(`new-${store.items.length}`, input.content, { itemType: input.itemType })
    store.items = [saved, ...store.items]
    return saved
  })
})
afterEach(() => {
  cleanup()
  onlineManager.setOnline(true)
})

describe("adding to the Inbox", () => {
  it("adds what was written and is ready for the next one at once", async () => {
    await openInbox()
    expect(addButton().disabled).toBe(true)

    write("  Ask about the new course  ")
    fireEvent.click(addButton())
    // Not only after the save: typing on must not lose a letter.
    expect(field().value).toBe("")
    expect(document.activeElement).toBe(field())
    write("Buy a notebook")

    expect(await screen.findByText("Ask about the new course")).toBeTruthy()
    expect(api.create.mock.calls).toEqual([
      [{ content: "Ask about the new course", itemType: "idea" }],
    ])
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Added to your inbox"))
    expect(field().value).toBe("Buy a notebook")
  })

  it("adds with Enter, and starts a new line with Shift+Enter", async () => {
    await openInbox()
    write("Buy a notebook")
    press({ shiftKey: true })
    expect(api.create).not.toHaveBeenCalled()

    press()
    expect(await screen.findByText("Buy a notebook")).toBeTruthy()
  })

  it.each([
    ["Chrome", { isComposing: true }],
    ["Safari", { keyCode: 229 }],
  ])("doesn't add when Enter only finishes a Korean syllable (%s)", async (_browser, init) => {
    await openInbox()
    write("공책 사기")
    press(init)
    expect(api.create).not.toHaveBeenCalled()

    press()
    expect(await screen.findByText("공책 사기")).toBeTruthy()
    expect(api.create).toHaveBeenCalledTimes(1)
  })

  it("saves the chosen type for this item only", async () => {
    await openInbox()
    expect(screen.queryByRole("combobox", { name: "Type" })).toBeNull()

    write("Call the library")
    choose("Type", "Task")
    fireEvent.click(addButton())

    await waitFor(() =>
      expect(api.create.mock.calls).toEqual([[{ content: "Call the library", itemType: "task" }]]),
    )
    write("The next thought")
    expect(screen.getByRole("combobox", { name: "Type" }).textContent).toBe("Idea")
  })

  it("gives the text and its type back when saving fails", async () => {
    await openInbox()
    api.create.mockRejectedValueOnce(new Error("Synthetic failure"))
    write("Don't lose this")
    choose("Type", "Task")
    press()

    await waitFor(() => expect(field().value).toBe("Don't lose this"))
    expect(screen.getByRole("combobox", { name: "Type" }).textContent).toBe("Task")
    expect(toast.error).toHaveBeenCalledWith(
      "Couldn't add that. Your text is back in the Inbox field.",
      expect.anything(),
    )
    expect(toast.success).not.toHaveBeenCalled()

    press()
    expect(await screen.findByText("Don't lose this", { selector: "li p" })).toBeTruthy()
  })

  it("keeps what was typed since when an earlier text comes back", async () => {
    await openInbox()
    api.create.mockRejectedValueOnce(new Error("Synthetic failure"))
    write("First thought")
    press()
    write("Second thought")
    await waitFor(() => expect(field().value).toBe("First thought\nSecond thought"))
  })

  it("has the text back in the field when the page was left before saving failed", async () => {
    await openInbox()
    let fail = () => {}
    api.create.mockImplementationOnce(
      () => new Promise((_, reject) => (fail = () => reject(new Error("Synthetic failure")))),
    )
    write("Written on the way out")
    press()
    await waitFor(() => expect(api.create).toHaveBeenCalled())
    cleanup()
    fail()
    await waitFor(() => expect(toast.error).toHaveBeenCalled())

    await openInbox()
    expect(field().value).toBe("Written on the way out")
  })

  it("shows it as well when the page is open again by then", async () => {
    await openInbox()
    let fail = () => {}
    api.create.mockImplementationOnce(
      () => new Promise((_, reject) => (fail = () => reject(new Error("Synthetic failure")))),
    )
    write("Written on the way out")
    press()
    await waitFor(() => expect(api.create).toHaveBeenCalled())
    cleanup()
    await openInbox()
    expect(field().value).toBe("")
    fail()
    await waitFor(() => expect(field().value).toBe("Written on the way out"))
  })

  it("keeps unsent text for whoever wrote it, also after leaving the page", async () => {
    await openInbox()
    write("Half a thought")
    choose("Type", "Task")
    cleanup()

    const writer = auth.userId
    auth.userId = "someone-else"
    await openInbox()
    expect(field().value).toBe("")
    cleanup()

    auth.userId = writer
    await openInbox()
    expect(field().value).toBe("Half a thought")
    expect(screen.getByRole("combobox", { name: "Type" }).textContent).toBe("Task")
  })

  it("gives the text back at once without a connection, instead of waiting for one", async () => {
    await openInbox()
    onlineManager.setOnline(false)
    api.create.mockRejectedValueOnce(new TypeError("Failed to fetch"))
    write("Written on the train")
    press()
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(field().value).toBe("Written on the train")
  })

  it("adds an item once when Enter is pressed twice", async () => {
    await openInbox()
    write("Only once")
    press()
    press()
    expect(await screen.findByText("Only once")).toBeTruthy()
    expect(api.create).toHaveBeenCalledTimes(1)
  })

  it("refuses spaces and very long text", async () => {
    await openInbox()
    write("   ")
    press()
    expect(addButton().disabled).toBe(true)
    expect(screen.queryByRole("alert")).toBeNull()

    write("x".repeat(4001))
    press()
    expect(addButton().disabled).toBe(true)
    expect(screen.getByRole("alert").textContent).toBe("Keep it under 4000 characters.")
    expect(api.create).not.toHaveBeenCalled()
  })
})

describe("a new item and the filters", () => {
  it("clears a search that would hide it", async () => {
    await openInbox([item("old", "Plan the garden")])
    const search = screen.getByRole<HTMLInputElement>("textbox", { name: "Search inbox" })
    fireEvent.change(search, { target: { value: "garden" } })

    write("Buy a notebook")
    press()

    expect(await screen.findByText("Buy a notebook")).toBeTruthy()
    expect(search.value).toBe("")
  })

  it("goes back to unprocessed items from the archive", async () => {
    await openInbox([item("old", "Plan the garden")])
    choose("Filter by status", "Archived")
    expect(await screen.findByText("Your Inbox is empty")).toBeTruthy()

    write("Buy a notebook")
    press()

    expect(await screen.findByText("Buy a notebook")).toBeTruthy()
    expect(screen.getByRole("combobox", { name: "Filter by status" }).textContent).toBe("Inbox")
  })

  it("leaves filters alone that already show it", async () => {
    await openInbox([item("old", "Plan the garden")])
    const search = screen.getByRole<HTMLInputElement>("textbox", { name: "Search inbox" })
    fireEvent.change(search, { target: { value: "garden" } })

    write("Water the garden")
    press()

    expect(await screen.findByText("Water the garden")).toBeTruthy()
    expect(search.value).toBe("garden")
  })
})
