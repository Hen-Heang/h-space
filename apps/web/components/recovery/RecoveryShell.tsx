"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Settings2 } from "lucide-react"

import { GrowthTabs } from "@/components/growth/GrowthTabs"
import { RecoverySettingsSheet } from "@/components/recovery/RecoverySettingsSheet"
import { BackLink } from "@/components/ui/back-link"
import { Button } from "@/components/ui/button"
import { GROWTH_PAGE_WIDTH, RECOVERY_SCREENS, recoveryScreenFor } from "@/lib/growth/views"
import { cn } from "@/lib/utils"

/**
 * Recovery's three screens (2026-12-10): Today · Plan · Insights, with
 * privacy settings as a sheet (`?settings=open`, so a link can open it).
 */
export function RecoveryShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(GROWTH_PAGE_WIDTH, "pb-14")}>
      <BackLink href="/home" label="Home" mobileOnly className="mb-2" />
      <GrowthTabs />
      <Suspense fallback={<RecoveryScreenTabs />}>
        <RecoveryScreenTabsWithSettings />
      </Suspense>
      {children}
    </div>
  )
}

function RecoveryScreenTabs({ actions }: { actions?: React.ReactNode }) {
  const pathname = usePathname()
  const current = recoveryScreenFor(pathname)
  return (
    <div className="mb-5 flex items-end justify-between gap-2 shadow-[inset_0_-1px_0_var(--border)]">
      <nav aria-label="Recovery" className="min-w-0">
        <ul className="flex flex-wrap gap-x-1">
          {RECOVERY_SCREENS.map(({ href, label }) => {
            const active = current === href
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center whitespace-nowrap rounded-t-md border-b-2 px-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-3",
                    active
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      {actions}
    </div>
  )
}

function RecoveryScreenTabsWithSettings() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const open = searchParams.get("settings") === "open"

  const setOpen = (next: boolean) => {
    const params = new URLSearchParams(searchParams.toString())
    if (next) params.set("settings", "open")
    else params.delete("settings")
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return (
    <>
      <RecoveryScreenTabs
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mb-1 min-h-9 shrink-0 text-muted-foreground"
            onClick={() => setOpen(true)}
          >
            <Settings2 size={16} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Settings</span>
          </Button>
        }
      />
      <RecoverySettingsSheet open={open} onOpenChange={setOpen} />
    </>
  )
}
