/** @vitest-environment jsdom */

import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/api", () => ({ pushApi: {} }))

import { RegisterServiceWorker } from "./register-service-worker"

const register = vi.fn(async () => ({}))

beforeEach(() => {
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { register } })
})
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
  Reflect.deleteProperty(navigator, "serviceWorker")
})

describe("RegisterServiceWorker", () => {
  it("installs the worker for the whole app in production", () => {
    vi.stubEnv("NODE_ENV", "production")
    render(<RegisterServiceWorker />)
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" })
  })

  it("does nothing in development", () => {
    vi.stubEnv("NODE_ENV", "development")
    render(<RegisterServiceWorker />)
    expect(register).not.toHaveBeenCalled()
  })

  it("does nothing in a browser without service workers", () => {
    vi.stubEnv("NODE_ENV", "production")
    Reflect.deleteProperty(navigator, "serviceWorker")
    expect(() => render(<RegisterServiceWorker />)).not.toThrow()
  })
})
