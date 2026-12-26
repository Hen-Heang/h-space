"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"

import { AdmissionGate } from "@/components/auth/admission-gate"
import { AppShell } from "@/components/layout/AppShell"
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow"
import { RegisterServiceWorker } from "@/components/providers/register-service-worker"
import { userApi } from "@/lib/api"
import { isAuthenticated, getUserId, onAuthChange } from "@/lib/auth-store"
import { hasCompletedOnboarding, markOnboardingComplete } from "@/lib/onboarding-store"
import { recordLastVisited, type WorkspaceId } from "@/lib/last-visited"
import { loginHref } from "@/lib/safe-next-path"
import { sectionRoutePrefixes } from "@/lib/navigation"

// The route layout owns only what has to live at the route boundary: the auth
// gate, the onboarding wizard, and last-visited tracking. Every piece of visual
// navigation chrome lives in <AppShell> (components/layout/*).

const TRACKED_WORKSPACES = Object.keys(sectionRoutePrefixes) as WorkspaceId[]

export default function MainLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname()
  const router = useRouter()

  const mounted = useSyncExternalStore(
    (callback) => {
      queueMicrotask(callback)
      return () => undefined
    },
    () => true,
    () => false,
  )

  useEffect(() => {
    if (!mounted) return
    // Carry the current page so sign-in can return to it — e.g. an MCP
    // connector's /oauth/consent?authorization_id=… (lib/safe-next-path.ts).
    const toLogin = () =>
      router.replace(loginHref(`${window.location.pathname}${window.location.search}`))
    if (!isAuthenticated()) {
      toLogin()
      return
    }
    // The session can also end mid-visit: a rejected token refresh, or a
    // sign-out in another tab.
    return onAuthChange(() => {
      if (!isAuthenticated()) toLogin()
    })
  }, [mounted, router])

  // Record the current route against its section so Today's "Continue" cards
  // can deep-link back into whatever the user was actually doing.
  useEffect(() => {
    const workspace = TRACKED_WORKSPACES.find((id) =>
      sectionRoutePrefixes[id].some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      ),
    )
    if (workspace) recordLastVisited(workspace, pathname)
  }, [pathname])

  if (!mounted) return null
  if (!isAuthenticated()) return null

  // Auth V2: with NEXT_PUBLIC_HSPACE_ADMISSION=enforce nothing below mounts
  // until admission is confirmed - and that includes effects. Anything that
  // reads user data (the onboarding profile lookup) must live in a component
  // inside the gate, never in this layout's own effects.
  return (
    <AdmissionGate>
      <AppShell>{children}</AppShell>
      <OnboardingCheck />
      <RegisterServiceWorker />
    </AdmissionGate>
  )
}

/**
 * Shows the welcome wizard once per account. Mounted only inside
 * <AdmissionGate>, so its kori_profiles read never runs for an account that
 * isn't (yet) admitted.
 */
function OnboardingCheck() {
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    if (!isAuthenticated()) return
    const userId = getUserId()
    if (!userId || hasCompletedOnboarding(userId)) return
    let active = true
    // Cross-device fallback: the "seen it" flag is local-only. Accounts that
    // finished the old Korean-learning wizard have a learning goal set, so
    // they never see the welcome again. Newer accounts have no server-side
    // flag and see it once per device.
    userApi
      .getById(userId)
      .then((profile) => {
        if (!active) return
        if (profile.learningGoal) markOnboardingComplete(userId)
        else setShowOnboarding(true)
      })
      .catch(() => {
        /* if the profile check fails, don't block the app on the wizard */
      })
    return () => {
      active = false
    }
  }, [])

  if (!showOnboarding) return null
  return (
    <OnboardingFlow
      onDone={() => {
        markOnboardingComplete(getUserId())
        setShowOnboarding(false)
      }}
    />
  )
}
