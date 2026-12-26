"use client"

import { ChevronRight } from "lucide-react"

import { NavRow } from "@/components/layout/NavItem"
import { useAiEnabled } from "@/components/providers/ai-features"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  isAiOnlyHref,
  isNavigationItemActive,
  moreNavItems,
  type NavSearchParams,
} from "@/lib/navigation"

const chevron = <ChevronRight size={16} aria-hidden className="shrink-0 opacity-40" />

/**
 * The phone's account menu, opened from the header's account button: one row
 * per destination without a bottom tab (Finance, Memory, My Apps, Ask Hengo),
 * then Settings (`moreNavItems`), with the theme switch in its header. It is
 * kept short on purpose; each workspace's own page leads to its other pages,
 * and the header's Search finds any page by name.
 */
export function MoreSheet({
  open,
  onOpenChange,
  pathname,
  searchParams,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  pathname: string
  searchParams: NavSearchParams
}) {
  const close = () => onOpenChange(false)
  const aiEnabled = useAiEnabled()
  // While AI is off, Ask Hengo (AI only) leaves the list.
  const items = aiEnabled ? moreNavItems : moreNavItems.filter((item) => !isAiOnlyHref(item.href))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] gap-0 rounded-t-xl pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {/* pr-14 keeps the theme switch clear of the sheet's close button. */}
        <SheetHeader className="flex-row items-center justify-between gap-3 pb-1 pr-14">
          <SheetTitle>Menu</SheetTitle>
          {/* The phone's theme switch. */}
          <ThemeToggle className="size-11 rounded-lg border-transparent bg-transparent shadow-none" />
          <SheetDescription className="sr-only">
            Finance, your other apps, and Settings.
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <nav aria-label="Menu" className="space-y-0.5">
            {items.map((item) => (
              <NavRow
                key={item.id}
                item={item}
                variant="list"
                showDescription
                active={isNavigationItemActive({ pathname, searchParams, item })}
                onNavigate={close}
                trailing={chevron}
              />
            ))}
          </nav>

          <p className="px-1 pt-4 text-xs text-muted-foreground">
            Looking for another page? Use Search at the top.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
