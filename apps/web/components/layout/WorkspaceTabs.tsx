"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowUpRight } from "lucide-react"

import { useAiEnabled } from "@/components/providers/ai-features"
import {
  getActiveTab,
  isAiOnlyHref,
  linkPath,
  workspaceTabs,
  type NavSectionId,
} from "@/lib/navigation"
import { cn } from "@/lib/utils"

/**
 * A workspace's local navigation — Planner's Tasks · Goals · Calendar · …,
 * Notes' Notes · Memories · Timeline — from `workspaceTabs` in
 * `lib/navigation.ts`. This is where a workspace's pages live instead of the
 * global sidebar. Real links, so back/forward, middle-click and pasted URLs
 * behave normally; on narrow screens the tabs wrap onto a second line rather
 * than scrolling sideways, so none hide off-screen. `actions` sits at the row's end (wrapping below on phones) so a
 * workspace's one primary action lives beside its tabs, not in a second hero.
 */
export function WorkspaceTabs({
  sectionId,
  actions,
  className,
}: {
  sectionId: NavSectionId
  actions?: React.ReactNode
  className?: string
}) {
  const pathname = usePathname()
  const aiEnabled = useAiEnabled()
  // While AI is off, AI-only tabs (Listening) are hidden — except on that
  // page itself, so the row still shows where you are.
  const tabs = (workspaceTabs[sectionId] ?? []).filter(
    (tab) => aiEnabled || !isAiOnlyHref(tab.href) || linkPath(tab.href) === pathname,
  )
  const active = getActiveTab(tabs, pathname)

  return (
    <div
      className={cn(
        // Phones: the divider belongs to the tab row (an inset shadow the
        // active tab's border paints over), and the action wraps below it
        // with no line of its own. From sm the row is one line and the
        // divider spans it.
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:border-b sm:border-border",
        className,
      )}
    >
      <nav
        aria-label="Workspace sections"
        className="min-w-0 shadow-[inset_0_-1px_0_var(--border)] sm:-mb-px sm:shadow-none"
      >
        <ul className="flex flex-wrap gap-x-1">
          {tabs.map((tab) => {
            const current = tab.id === active?.id
            return (
              <li key={tab.id}>
                {tab.href.startsWith("http") ? (
                  <a
                    href={tab.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative flex min-h-11 items-center gap-1 whitespace-nowrap rounded-t-md border-b-2 border-transparent px-2 text-sm font-medium sm:px-3 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    {tab.label}
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <Link
                    href={tab.href}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "relative flex min-h-11 items-center whitespace-nowrap rounded-t-md border-b-2 px-2 text-sm font-medium sm:px-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      current
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </nav>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pb-2">{actions}</div>
      )}
    </div>
  )
}
