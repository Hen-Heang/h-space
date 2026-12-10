"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"

import { handleGoogleCredential, loadGoogleScript, makeNonce } from "@/lib/google-auth"

// Minimal typing for the Google Identity Services global.
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
        }
      }
    }
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

export function GoogleSignInButton({
  onError,
  onMfaRequired,
  redirectTo = "/home",
}: {
  onError?: (message: string) => void
  /** The account has two-step verification; finish with authApi.verifyMfa(factorId, code). */
  onMfaRequired?: (factorId: string) => void
  redirectTo?: string
}) {
  const router = useRouter()
  const { resolvedTheme } = useTheme()
  const theme = resolvedTheme === "dark" ? "filled_black" : "outline"
  const containerRef = useRef<HTMLDivElement>(null)
  // Read at callback time, so an inline handler doesn't re-initialize Google
  // Identity Services on every render.
  const onMfaRequiredRef = useRef(onMfaRequired)
  useEffect(() => {
    onMfaRequiredRef.current = onMfaRequired
  })

  useEffect(() => {
    if (!CLIENT_ID) {
      onError?.("Google sign-in is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID).")
      return
    }

    let cancelled = false

    void (async () => {
      try {
        await loadGoogleScript()
        if (cancelled || !containerRef.current || !window.google) return

        // Google embeds the hash; Supabase gets the raw value and checks they
        // match, so a captured ID token can't be replayed.
        const { nonce, hashedNonce } = await makeNonce()

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          nonce: hashedNonce,
          callback: async (response: { credential: string }) => {
            try {
              const result = await handleGoogleCredential(response.credential, nonce)
              if (result.status === "mfa_required") {
                const handleMfa = onMfaRequiredRef.current
                if (handleMfa) handleMfa(result.factorId)
                else onError?.("Two-step verification is required. Sign in from the login page.")
                return
              }
              router.push(redirectTo)
            } catch (error) {
              onError?.(error instanceof Error ? error.message : "Google sign-in failed.")
            }
          },
        })

        // Match the form width (GSI accepts 200-400px); redo on theme change.
        const width = Math.min(
          400,
          Math.max(200, Math.round(containerRef.current.clientWidth || 360)),
        )
        containerRef.current.replaceChildren()
        window.google.accounts.id.renderButton(containerRef.current, {
          theme,
          size: "large",
          text: "continue_with",
          shape: "pill",
          width,
        })
      } catch (error) {
        onError?.(error instanceof Error ? error.message : "Could not load Google sign-in.")
      }
    })()

    return () => {
      cancelled = true
    }
  }, [router, onError, redirectTo, theme])

  // Fixed height (GSI large button = 40px) so the page doesn't shift when the
  // script finishes loading; same width as the form column.
  return <div ref={containerRef} className="flex h-10 w-full justify-center" />
}
