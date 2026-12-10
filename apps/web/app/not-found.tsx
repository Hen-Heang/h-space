"use client"

import { useSyncExternalStore } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, LayoutDashboard, LogIn } from "lucide-react"

import { Button } from "@/components/ui/button"
import { isAuthenticated, onAuthChange } from "@/lib/auth-store"

export default function NotFound() {
  // The session lives in localStorage, so signed-out is the server/first-paint
  // answer and signed-in users switch over after hydration.
  const signedIn = useSyncExternalStore(onAuthChange, isAuthenticated, () => false)

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center text-foreground">
      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-[22.5%] shadow-sm ring-1 ring-border/50">
        <Image
          src="/icons/h-space-mark.svg"
          unoptimized
          alt="H-Space logo"
          width={56}
          height={56}
          className="h-full w-full"
        />
      </div>

      <p className="mt-8 text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground/60">
        Error 404
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Page not found</h1>
      <p className="mt-3 max-w-sm text-sm font-medium text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {signedIn ? (
          <Button
            asChild
            className="h-11 rounded-xl bg-blue-600 px-6 font-semibold hover:bg-blue-500"
          >
            <Link href="/dashboard">
              <LayoutDashboard size={18} className="mr-2" />
              Back to dashboard
            </Link>
          </Button>
        ) : (
          <>
            <Button
              asChild
              className="h-11 rounded-xl bg-blue-600 px-6 font-semibold hover:bg-blue-500"
            >
              <Link href="/">
                <ArrowLeft size={18} className="mr-2" />
                Back to home
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-xl border-border bg-background/50 px-6 font-medium backdrop-blur-sm"
            >
              <Link href="/login">
                <LogIn size={18} className="mr-2" />
                Sign in
              </Link>
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
