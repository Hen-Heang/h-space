"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"

// Shown in place of a page or panel whose only job is to call the AI routes,
// while API-powered AI is switched off (SEC-01A, MIN-04). Calm and factual:
// it says the feature is off and offers a way back, nothing more.
export function AiOffNotice({
  title = "AI features are turned off",
  description = "This part of H-Space uses AI, which is switched off for now. Everything else works as usual.",
  backHref = "/home",
  backLabel = "Back to Overview",
  secondaryAction,
  className,
}: {
  title?: string
  description?: string
  backHref?: string
  backLabel?: string
  /** Optional extra way forward, shown before the back link (e.g. a non-AI part of the page). */
  secondaryAction?: ReactNode
  className?: string
}) {
  return (
    <EmptyState
      surface
      icon={Sparkles}
      title={title}
      description={description}
      className={className}
      action={
        <div className="flex flex-col items-center gap-2 sm:flex-row">
          {secondaryAction}
          <Button asChild variant="outline">
            <Link href={backHref}>{backLabel}</Link>
          </Button>
        </div>
      }
    />
  )
}
