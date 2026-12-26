"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Search } from "lucide-react"

import { NotificationBell } from "@/components/notifications/NotificationBell"
import { UserAvatar } from "@/components/ui/UserAvatar"
import {
  allNavItems,
  getActiveNavItem,
  getSectionForPath,
  linkPath,
  type NavSearchParams,
} from "@/lib/navigation"

import { MoreSheet } from "./MoreSheet"
import { useMobileHeaderTitleValue } from "./mobile-header-title"

const ACTION_BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"

/** A route is a "detail" view when it sits below a nav destination. */
export function isDetailRoute(pathname: string): boolean {
  return !allNavItems.some((item) => linkPath(item.href) === pathname)
}

/**
 * Contextual mobile header. Root pages get a title plus a full row of
 * actions; detail pages get `Back | Title | Search Menu`. The account button
 * (the user's avatar) opens the menu — `MoreSheet`: Finance, Memory, My Apps,
 * Settings and the theme switch — which replaced the bottom bar's "More" tab
 * in Hengo V2 (2026-12-26), so the bar holds only the four destinations.
 */
export function MobileHeader({
  pathname,
  searchParams,
  onOpenSearch,
}: {
  pathname: string
  searchParams: NavSearchParams
  onOpenSearch: () => void
}) {
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const publishedTitle = useMobileHeaderTitleValue()
  const detail = isDetailRoute(pathname)

  const section = getSectionForPath(pathname, searchParams)
  const navLabel = getActiveNavItem(pathname, searchParams)?.label
  const title = publishedTitle ?? navLabel ?? section?.label ?? "H-Space"

  return (
    <header className="sticky top-0 z-30 flex items-center gap-1 border-b border-border bg-background/95 py-2 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-sm">
      {detail && (
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className={ACTION_BUTTON}
        >
          <ArrowLeft size={20} />
        </button>
      )}

      <h1
        className={`min-w-0 flex-1 truncate text-page-title font-semibold tracking-tight text-foreground ${detail ? "" : "pl-2"}`}
      >
        {title}
      </h1>

      <button type="button" onClick={onOpenSearch} aria-label="Search" className={ACTION_BUTTON}>
        <Search size={20} />
      </button>
      {/* Notifications stay off detail pages: four 44px targets don't fit
          beside a back button and a title on a 390px screen, and the bell is
          one tap away on any root page. */}
      {!detail && (
        <NotificationBell className="size-11 rounded-lg border-transparent bg-transparent shadow-none hover:bg-accent" />
      )}

      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        className={ACTION_BUTTON}
      >
        <UserAvatar className="size-7 rounded-full" />
      </button>
      <MoreSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        pathname={pathname}
        searchParams={searchParams}
      />
    </header>
  )
}
