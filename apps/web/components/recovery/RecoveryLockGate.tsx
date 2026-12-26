"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CircleAlert, LockKeyhole, ShieldCheck, type LucideIcon } from "lucide-react"

import { RecoveryPageSkeleton } from "@/components/recovery/RecoveryPageSkeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useRecoveryPrivacy } from "@/hooks/useRecovery"
import {
  hasRecoveryLockCredential,
  isRecoveryUnlocked,
  lockRecovery,
  unlockRecovery,
} from "@/lib/recovery-lock"

/** The full-screen card shown instead of a Recovery page while it is closed. */
function ClosedScreen({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-[65] flex min-h-[100dvh] items-center justify-center bg-background px-5">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 text-center shadow-sm">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon size={24} aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        {children}
        <Button asChild variant="ghost" className="mt-2 w-full">
          <Link href="/home">Leave Recovery</Link>
        </Button>
      </div>
    </div>
  )
}

/**
 * Keeps every Recovery page closed until it's known that it may open: the
 * privacy lock is off, or this device's PIN was entered.
 *
 * It fails closed. If the privacy settings can't be loaded, nobody knows
 * whether the lock is on, so the pages stay closed: behind the PIN when this
 * device has one, otherwise behind "Try again".
 */
export function RecoveryLockGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { settings, loading, refetch } = useRecoveryPrivacy()
  const [unlocked, setUnlocked] = useState(isRecoveryUnlocked)
  const [pin, setPin] = useState("")
  const [pinError, setPinError] = useState("")
  const [checking, setChecking] = useState(false)

  const hasCredential = hasRecoveryLockCredential()
  // Settings that loaded once still count after a failed refresh. With none
  // at all, a PIN saved on this device means the lock was on.
  const lockOn = settings ? settings.lockEnabled : hasCredential

  useEffect(() => {
    if (!lockOn) return
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") lockRecovery()
      if (document.visibilityState === "visible") setUnlocked(isRecoveryUnlocked())
    }
    document.addEventListener("visibilitychange", handleVisibility)
    return () => document.removeEventListener("visibilitychange", handleVisibility)
  }, [lockOn])

  // An open gate is checked before `loading`. After a failed load, a page that
  // reads these settings too starts the request again, which sets `loading`
  // again. Closing for that would unmount the page, reopen it, and so on: the
  // Recovery screens stayed blank and never stopped sending requests.
  if (unlocked || (settings && !settings.lockEnabled)) return children
  if (loading) return <RecoveryPageSkeleton />
  if (settings && !hasCredential && pathname === "/growth/recovery/settings") return children

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setChecking(true)
    setPinError("")
    try {
      if (await unlockRecovery(pin)) {
        setUnlocked(true)
        setPin("")
      } else setPinError("That PIN did not match.")
    } finally {
      setChecking(false)
    }
  }

  if (hasCredential)
    return (
      <ClosedScreen
        icon={LockKeyhole}
        title="Recovery is locked"
        description="Enter the local PIN for this device. The workspace locks again when the app moves to the background."
      >
        <form onSubmit={submit} className="mt-6 space-y-3">
          <Input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]*"
            minLength={4}
            maxLength={8}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
            aria-label="Recovery PIN"
            className="h-12 text-center font-mono text-lg tracking-[0.3em]"
            autoFocus
          />
          {pinError && (
            <p role="alert" className="text-sm text-destructive">
              {pinError}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={checking || pin.length < 4}>
            {checking ? "Checking…" : "Unlock"}
          </Button>
        </form>
      </ClosedScreen>
    )

  if (settings)
    return (
      <ClosedScreen
        icon={ShieldCheck}
        title="Recovery is locked"
        description="Set up a local PIN on this device before opening private records."
      >
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/growth/recovery/settings">Set up this device</Link>
        </Button>
      </ClosedScreen>
    )

  return (
    <ClosedScreen
      icon={CircleAlert}
      title="Couldn't check your privacy lock"
      description="Recovery stays closed until we know whether it's locked. Check your connection and try again."
    >
      <Button type="button" size="lg" className="mt-6 w-full" onClick={() => void refetch()}>
        Try again
      </Button>
    </ClosedScreen>
  )
}
