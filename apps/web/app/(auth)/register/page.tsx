"use client"

import Link from "next/link"
import { ArrowRight, UserPlus } from "lucide-react"

import { AuthHeading, AuthShell, authSubmitClass } from "@/components/auth/auth-shell"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// H-Space has no self sign-up since sign-in moved to Supabase Auth
// (2026-11-21, docs/SPRING_EXIT_PLAN.md): the owner adds people in the
// Supabase dashboard, and they sign in with an email code. The route stays so
// old links and the login page's "Get access" link still land somewhere.
export default function RegisterPage() {
  return (
    <AuthShell>
      <AuthHeading
        icon={UserPlus}
        title="H-Space is invite-only"
        description="H-Space is a private space, so accounts are added by its owner. If you've been added, sign in with an email code — no password needed."
      />
      {/* Full-width buttons like the other auth pages: the email code is the
          suggested way in, the password the secondary one. */}
      <div className="flex flex-col gap-3">
        <Button asChild className={cn(authSubmitClass, "gap-2")}>
          <Link href="/login?method=email-code">
            Sign in with an email code <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-12 w-full rounded-[14px] text-sm font-semibold"
        >
          <Link href="/login">Sign in with a password</Link>
        </Button>
      </div>
    </AuthShell>
  )
}
