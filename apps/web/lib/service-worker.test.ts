/** @vitest-environment jsdom */

import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it, vi } from "vitest"

// public/sw.js is a plain script and not a module, so it's run here with a
// synthetic browser around it.
const PUBLIC = join(__dirname, "..", "public")
const source = readFileSync(join(PUBLIC, "sw.js"), "utf8")
const offlinePage = readFileSync(join(PUBLIC, "offline.html"), "utf8")

type FetchEventLike = {
  request: { mode: string; method: string; url: string }
  preloadResponse?: Promise<unknown>
  respondWith: (response: Promise<unknown>) => void
}

const offline = () => Promise.reject(new TypeError("Failed to fetch"))

function startWorker(options: { saveFails?: boolean; oldCaches?: string[] } = {}) {
  const handlers: Record<string, (event: unknown) => void> = {}
  const stored = new Map<string, string[]>((options.oldCaches ?? []).map((name) => [name, []]))
  const network = vi.fn<(request: unknown) => Promise<unknown>>(offline)
  const self = {
    addEventListener: (type: string, handler: (event: unknown) => void) => {
      handlers[type] = handler
    },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => undefined) },
    registration: { navigationPreload: { enable: vi.fn(async () => undefined) } },
  }
  const caches = {
    open: async (name: string) => {
      if (!stored.has(name)) stored.set(name, [])
      return {
        add: async (request: { url: string }) => {
          if (options.saveFails) throw new TypeError("Failed to fetch")
          stored.get(name)?.push(request.url)
        },
      }
    },
    keys: async () => [...stored.keys()],
    delete: async (name: string) => stored.delete(name),
    match: async (url: string) =>
      [...stored.values()].some((urls) => urls.includes(url)) ? `saved ${url}` : undefined,
  }
  class Request {
    constructor(readonly url: string) {}
  }
  const Response = { error: () => "browser error page" }

  new Function("self", "caches", "fetch", "Request", "Response", source)(
    self,
    caches,
    network,
    Request,
    Response,
  )

  /** Runs install or activate and waits for the work that it announces. */
  const run = async (type: "install" | "activate") => {
    let work: unknown
    handlers[type]({ waitUntil: (promise: unknown) => (work = promise) })
    await work
  }
  /** What the page gets, or "not handled" when the browser does it alone. */
  const load = async (
    request: Partial<FetchEventLike["request"]>,
    preloadResponse?: Promise<unknown>,
  ) => {
    let response: Promise<unknown> | undefined
    const event: FetchEventLike = {
      request: { mode: "navigate", method: "GET", url: "/learn", ...request },
      preloadResponse,
      respondWith: (promise) => (response = promise),
    }
    handlers.fetch(event)
    return response === undefined ? "not handled" : await response
  }
  return { run, load, network, self, stored: () => [...stored.values()].flat(), caches }
}

describe("service worker: offline screen", () => {
  it("shows the offline page when a page can't be reached", async () => {
    const worker = startWorker()
    await worker.run("install")
    expect(await worker.load({})).toBe("saved /offline.html")
  })

  it("shows it as well when the browser's early request fails", async () => {
    const worker = startWorker()
    await worker.run("install")
    expect(await worker.load({}, offline())).toBe("saved /offline.html")
    expect(worker.network).not.toHaveBeenCalled()
  })

  it("passes a page that loads through, without asking for it twice", async () => {
    const worker = startWorker()
    await worker.run("install")
    expect(await worker.load({}, Promise.resolve("early page"))).toBe("early page")
    expect(worker.network).not.toHaveBeenCalled()

    worker.network.mockResolvedValueOnce("page")
    expect(await worker.load({}, Promise.resolve(undefined))).toBe("page")
    expect(worker.network).toHaveBeenCalledTimes(1)
  })

  it("stores nothing but the offline page, whatever is opened", async () => {
    const worker = startWorker()
    await worker.run("install")
    await worker.run("activate")
    worker.network.mockResolvedValue("private page")
    await worker.load({ url: "/vault" })
    await worker.load({ url: "/finance" })
    expect(worker.stored()).toEqual(["/offline.html"])
  })

  it("stays out of data requests, files and form posts", async () => {
    const worker = startWorker()
    await worker.run("install")
    expect(await worker.load({ mode: "cors", url: "/api/vault" })).toBe("not handled")
    expect(await worker.load({ mode: "no-cors", url: "/icons/icon-192.png" })).toBe("not handled")
    expect(await worker.load({ method: "POST" })).toBe("not handled")
  })

  it("still installs when the page can't be saved, because notifications need it", async () => {
    const worker = startWorker({ saveFails: true })
    await expect(worker.run("install")).resolves.toBeUndefined()
    expect(worker.self.skipWaiting).toHaveBeenCalled()
    expect(await worker.load({})).toBe("browser error page")
  })

  it("removes older offline pages and no other cache", async () => {
    const worker = startWorker({ oldCaches: ["h-space-offline-0", "something-else"] })
    await worker.run("install")
    await worker.run("activate")
    const names = await worker.caches.keys()
    expect(names).not.toContain("h-space-offline-0")
    expect(names).toContain("something-else")
    expect(worker.stored()).toEqual(["/offline.html"])
    expect(worker.self.clients.claim).toHaveBeenCalled()
  })
})

describe("offline page", () => {
  const page = new DOMParser().parseFromString(offlinePage, "text/html")

  it("needs nothing from the network", () => {
    // Icons, fonts, styles and scripts would all be missing without a connection.
    expect(page.querySelectorAll("[src], link[href], use[href]")).toHaveLength(0)
    expect(offlinePage).not.toMatch(/url\(|@import|\bfetch\(/)
  })

  it("says what's wrong and offers the page again", () => {
    expect(page.querySelector("h1")?.textContent).toBe("Can't connect to H-Space")
    const link = [...page.querySelectorAll("a")].find((a) => a.textContent === "Try again")
    // Empty = the address that the user was opening.
    expect(link?.getAttribute("href")).toBe("")
  })
})
