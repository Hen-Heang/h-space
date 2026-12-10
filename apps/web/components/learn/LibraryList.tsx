import Link from "next/link"
import { CalendarDays, ChevronRight } from "lucide-react"

import { linkPath, navSections, workspaceTabs, type NavItem } from "@/lib/navigation"

import { RoadmapLibraryItem } from "./RoadmapLibraryItem"

// The rest of the Learning workspace — routes that don't open inside one of
// its three tabs (Today, Library, Speak), such as History. Derived from the
// registry so a new Learning route shows up here without a second list to
// maintain. The weekday study plan (Today's ?view=plan) isn't a registry
// entry, so it's appended by hand; so is the dev roadmap, which the registry
// files under the Planner (RoadmapLibraryItem).
const tabPaths = new Set((workspaceTabs.learn ?? []).map((tab) => linkPath(tab.href)))

const weekdayPlan: NavItem = {
  id: "learn-weekday-plan",
  href: "/learn?view=plan",
  label: "Weekday study plan",
  icon: CalendarDays,
  description: "A topic for each weekday, with a timed schedule",
}

const libraryItems: NavItem[] = [
  ...(navSections.find((s) => s.id === "learn")?.items ?? []).filter(
    (item) => !item.soon && !tabPaths.has(linkPath(item.href)),
  ),
  weekdayPlan,
]

export function LibraryList() {
  return (
    <section aria-labelledby="library-heading" className="space-y-3">
      <h2 id="library-heading" className="text-sm font-semibold text-foreground">
        Library
      </h2>
      <ul className="app-surface divide-y divide-border overflow-hidden sm:grid sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
        {libraryItems.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className="group flex min-h-14 items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground">{item.label}</span>
                  {item.description && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  )}
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </li>
          )
        })}
        {/* A study plan, so its visible door is here; shows browser-local progress. */}
        <RoadmapLibraryItem />
      </ul>
    </section>
  )
}
