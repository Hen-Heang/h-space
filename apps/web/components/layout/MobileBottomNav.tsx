"use client"

import { useState } from "react"
import Link from "next/link"

import { MoreSheet } from "@/components/layout/MoreSheet"
import {
  isMoreRoute,
  isNavigationItemActive,
  mobileNavItems,
  moreIcon as MoreIcon,
  type NavSearchParams,
} from "@/lib/navigation"
import { cn } from "@/lib/utils"

const TAB =
  "relative z-10 flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full py-1.5 outline-none transition-[color,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:scale-95 motion-reduce:active:scale-100"

function TabLabel({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        // text-xs is the 13px floor (globals.css); five tabs still fit at 320px.
        "w-full truncate px-0.5 text-center text-xs leading-none",
        active ? "font-semibold" : "font-medium",
      )}
    >
      {children}
    </span>
  )
}

/**
 * Mobile bottom bar: Home · Planner · Finance · Learning (`mobileNavItems`, the
 * sidebar's order) plus a "More" trigger that opens `MoreSheet` (Settings,
 * then every page by workspace). More reads as current on any route
 * none of the four tabs owns.
 *
 * The bar is a quiet floating capsule: a solid card fill, one hairline
 * border and a soft shadow, with a neutral "lens" that slides behind the
 * current tab (no glass, no bounce). With reduced motion the lens jumps
 * instead of sliding. Its height is mirrored in AppShell's
 * `--shell-bottom-nav-h`.
 *
 * When the soft keyboard is open the whole element is unmounted by `AppShell`
 * rather than hidden, so nothing inside stays in the tab order.
 */
export function MobileBottomNav({
  pathname,
  searchParams,
}: {
  pathname: string
  searchParams: NavSearchParams
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const moreActive = isMoreRoute(pathname, searchParams)
  const activeIndex = moreActive
    ? mobileNavItems.length
    : mobileNavItems.findIndex((item) => isNavigationItemActive({ pathname, searchParams, item }))
  const tabCount = mobileNavItems.length + 1

  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]"
    >
      <ul
        className={cn(
          "pointer-events-auto relative mx-auto flex max-w-lg items-stretch rounded-full p-1",
          "border border-border bg-card",
          "shadow-[0_6px_20px_-10px_rgb(0_0_0/0.18)] dark:shadow-[0_6px_20px_-10px_rgb(0_0_0/0.6)]",
        )}
      >
        {activeIndex >= 0 && (
          <li
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-y-1 left-1 rounded-full bg-muted",
              "transition-transform duration-300 ease-out motion-reduce:transition-none",
            )}
            style={{
              width: `calc((100% - 0.5rem) / ${tabCount})`,
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />
        )}
        {mobileNavItems.map((item) => {
          const active = isNavigationItemActive({ pathname, searchParams, item })
          const Icon = item.icon
          return (
            <li key={item.id} className="flex min-w-0 flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(TAB, active ? "text-primary" : "text-muted-foreground")}
              >
                <Icon size={20} strokeWidth={active ? 2.3 : 2} aria-hidden className="shrink-0" />
                <TabLabel active={active}>{item.shortLabel ?? item.label}</TabLabel>
              </Link>
            </li>
          )
        })}
        <li className="flex min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-current={moreActive ? "page" : undefined}
            className={cn(TAB, moreActive ? "text-primary" : "text-muted-foreground")}
          >
            <MoreIcon
              size={20}
              strokeWidth={moreActive ? 2.3 : 2}
              aria-hidden
              className="shrink-0"
            />
            <TabLabel active={moreActive}>More</TabLabel>
          </button>
        </li>
      </ul>
      <MoreSheet
        open={moreOpen}
        onOpenChange={setMoreOpen}
        pathname={pathname}
        searchParams={searchParams}
      />
    </nav>
  )
}
