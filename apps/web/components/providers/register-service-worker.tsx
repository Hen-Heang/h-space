"use client"

import { useEffect } from "react"

import { registerServiceWorker } from "@/lib/push"

/**
 * Installs the service worker (public/sw.js) for every signed-in user, because
 * it shows the offline screen. Before, only turning on notifications did that.
 *
 * Production only: in development it would sit between the browser and
 * `next dev`.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    // The app works the same without it, so a failure needs no message.
    registerServiceWorker().catch(() => undefined)
  }, [])

  return null
}
