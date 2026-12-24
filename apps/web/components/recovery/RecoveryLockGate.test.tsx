/** @vitest-environment jsdom */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { RecoveryPrivacySettings } from "@/lib/types"

const getPrivacySettings = vi.hoisted(() => vi.fn<() => Promise<RecoveryPrivacySettings>>())
const nav = vi.hoisted(() => ({ pathname: "/growth/recovery" }))

vi.mock("@/lib/api", () => ({ recoveryApi: { getPrivacySettings }, progressApi: {} }))
vi.mock("@/lib/auth-store", () => ({ getUserId: () => "user-1" }))
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
}))

const { useRecoveryPrivacy } = await import("@/hooks/useRecovery")
const { lockRecovery, setRecoveryPin } = await import("@/lib/recovery-lock")
const { RecoveryLockGate } = await import("./RecoveryLockGate")

const PIN = "4826"
const settings = (lockEnabled: boolean) => ({ lockEnabled }) as RecoveryPrivacySettings
const failure = () => new Error("synthetic failure")

/** Reads the same settings as the gate, as the real Recovery screens do. */
function PrivatePage() {
  useRecoveryPrivacy()
  return <p>private records</p>
}

function openRecovery() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <RecoveryLockGate>
        <PrivatePage />
      </RecoveryLockGate>
    </QueryClientProvider>,
  )
  return queryClient
}

async function savePinOnThisDevice() {
  await setRecoveryPin(PIN)
  lockRecovery()
}

function enterPin(pin: string) {
  fireEvent.change(screen.getByLabelText("Recovery PIN"), { target: { value: pin } })
  fireEvent.click(screen.getByRole("button", { name: "Unlock" }))
}

function setVisibility(state: "hidden" | "visible") {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: state })
  document.dispatchEvent(new Event("visibilitychange"))
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  nav.pathname = "/growth/recovery"
  getPrivacySettings.mockReset()
})
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(document, "visibilityState")
})

describe("RecoveryLockGate", () => {
  it("opens when the lock is off", async () => {
    getPrivacySettings.mockResolvedValue(settings(false))
    openRecovery()
    expect(await screen.findByText("private records")).toBeTruthy()
  })

  it("asks for the PIN when the lock is on, and opens only for the right one", async () => {
    await savePinOnThisDevice()
    getPrivacySettings.mockResolvedValue(settings(true))
    openRecovery()

    await screen.findByLabelText("Recovery PIN")
    expect(screen.queryByText("private records")).toBeNull()

    enterPin("1111")
    expect((await screen.findByRole("alert")).textContent).toBe("That PIN did not match.")
    expect(screen.queryByText("private records")).toBeNull()

    enterPin(PIN)
    expect(await screen.findByText("private records")).toBeTruthy()
  })

  it("lets a device without a PIN reach the settings page to set one up", async () => {
    getPrivacySettings.mockResolvedValue(settings(true))
    nav.pathname = "/growth/recovery/settings"
    openRecovery()
    expect(await screen.findByText("private records")).toBeTruthy()
  })
})

// The bug: a failed settings request opened the page without asking for the PIN.
describe("RecoveryLockGate when the privacy settings can't be loaded", () => {
  it("still asks for this device's PIN", async () => {
    await savePinOnThisDevice()
    getPrivacySettings.mockRejectedValue(failure())
    openRecovery()

    expect(await screen.findByLabelText("Recovery PIN")).toBeTruthy()
    expect(screen.queryByText("private records")).toBeNull()
  })

  it("stays closed on a device without a PIN, and Try again opens it once the lock is known to be off", async () => {
    getPrivacySettings.mockRejectedValueOnce(failure()).mockResolvedValue(settings(false))
    openRecovery()

    expect(await screen.findByText("Couldn't check your privacy lock")).toBeTruthy()
    expect(screen.queryByText("private records")).toBeNull()
    expect(screen.getByRole("link", { name: "Leave Recovery" }).getAttribute("href")).toBe("/home")

    fireEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(await screen.findByText("private records")).toBeTruthy()
  })

  it("stays closed on the settings page too, because the lock may be on", async () => {
    getPrivacySettings.mockRejectedValue(failure())
    nav.pathname = "/growth/recovery/settings"
    openRecovery()
    expect(await screen.findByText("Couldn't check your privacy lock")).toBeTruthy()
    expect(screen.queryByText("private records")).toBeNull()
  })

  it("stays open after the PIN, without closing and reloading over and over", async () => {
    await savePinOnThisDevice()
    getPrivacySettings.mockRejectedValue(failure())
    openRecovery()
    await screen.findByLabelText("Recovery PIN")

    enterPin(PIN)
    await screen.findByText("private records")
    // The page asks for the settings once more by itself; let that fail too.
    await waitFor(() => expect(getPrivacySettings).toHaveBeenCalledTimes(2))
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)))

    expect(screen.getByText("private records")).toBeTruthy()
    expect(getPrivacySettings).toHaveBeenCalledTimes(2)
  })

  it("locks again when the app goes to the background", async () => {
    await savePinOnThisDevice()
    getPrivacySettings.mockRejectedValue(failure())
    openRecovery()
    await screen.findByLabelText("Recovery PIN")
    enterPin(PIN)
    await screen.findByText("private records")

    act(() => setVisibility("hidden"))
    act(() => setVisibility("visible"))

    expect(await screen.findByLabelText("Recovery PIN")).toBeTruthy()
    expect(screen.queryByText("private records")).toBeNull()
  })

  it("keeps the lock on when only a later refresh fails", async () => {
    await savePinOnThisDevice()
    getPrivacySettings.mockResolvedValueOnce(settings(true)).mockRejectedValue(failure())
    const queryClient = openRecovery()
    await screen.findByLabelText("Recovery PIN")

    await act(() => queryClient.refetchQueries({ queryKey: ["recovery", "privacy"] }))

    expect(getPrivacySettings).toHaveBeenCalledTimes(2)
    expect(screen.getByLabelText("Recovery PIN")).toBeTruthy()
    expect(screen.queryByText("private records")).toBeNull()
  })
})
