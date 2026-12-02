"use client"

import { useMemo, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { projectIcons } from "@/components/home/MyAppsSection"
import { PageSection } from "@/components/ui/page-section"
import { filterApps, parseAppFavorites, readAppFavoritesRaw } from "@/lib/apps-catalog"
import {
  HOME_SECTION_HREFS,
  mergeHomeShortcuts,
  resolveRecentDestinations,
} from "@/lib/home-dashboard"
import { readRecentNavIds } from "@/lib/last-visited"
import { allNavItems, todayItem, type NavItem } from "@/lib/navigation"
import { hSpaceProjects } from "@/lib/projects"

import { AppShortcut, HOME_LINK } from "./home-primitives"

const ITEMS_BY_ID: ReadonlyMap<string, NavItem> = new Map(
  allNavItems.filter((item) => !item.soon).map((item) => [item.id, item]),
)

// Favorites only change on /apps and recents only on navigation — never while
// Overview is on screen — so there is nothing to subscribe to.
const subscribeNoop = () => () => {}
const SHORTCUT_LIMIT = 4

type Shortcut = {
  key: string
  href: string
  title: string
  icon: React.ElementType
  favorite: boolean
}

/**
 * Home's one list of places to go: recent destinations (the Quick Switcher's
 * list, recorded by AppShell's RecentTracker) first, then app shortcuts with
 * the same favorites as `/apps`. Each destination appears once, and pages
 * Home already links to (tasks, goals, habits, Learning) are left out.
 * The complete, searchable catalog stays at `/apps`.
 */
export function QuickAccess() {
  const favoritesRaw = useSyncExternalStore(subscribeNoop, readAppFavoritesRaw, () => "[]")
  // A joined string keeps the snapshot referentially stable between reads;
  // the server snapshot is empty, so recents join after hydration.
  const recentKey = useSyncExternalStore(
    subscribeNoop,
    () => readRecentNavIds().join(","),
    () => "",
  )

  const shortcuts = useMemo(() => {
    const favorites = new Set(parseAppFavorites(favoritesRaw))
    const recents: Shortcut[] = resolveRecentDestinations(
      recentKey ? recentKey.split(",") : [],
      ITEMS_BY_ID,
      { excludeIds: [todayItem.id], limit: SHORTCUT_LIMIT * 2 },
    ).map((item) => ({
      key: `recent-${item.id}`,
      href: item.href,
      title: item.label,
      icon: item.icon,
      favorite: false,
    }))
    const apps: Shortcut[] = filterApps(
      hSpaceProjects,
      { query: "", category: "all", favoritesOnly: false },
      favorites,
    ).flatMap((project) =>
      project.links
        .filter((link) => link.kind === "app")
        .map((link) => ({
          key: `app-${project.id}-${link.href}`,
          href: link.href,
          title: project.name,
          icon: projectIcons[project.id],
          favorite: favorites.has(project.id),
        })),
    )
    return mergeHomeShortcuts([recents, apps], {
      excludeHrefs: HOME_SECTION_HREFS,
      limit: SHORTCUT_LIMIT,
    })
  }, [favoritesRaw, recentKey])

  return (
    <PageSection
      title="Shortcuts"
      action={
        <Link href="/apps" className={HOME_LINK}>
          Browse apps
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      }
    >
      {shortcuts.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">Places you visit will show up here.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((shortcut) => (
            <AppShortcut
              key={shortcut.key}
              href={shortcut.href}
              title={shortcut.title}
              icon={shortcut.icon}
              favorite={shortcut.favorite}
              external={!shortcut.href.startsWith("/")}
            />
          ))}
        </ul>
      )}
    </PageSection>
  )
}
