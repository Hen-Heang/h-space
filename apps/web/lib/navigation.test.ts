import { afterEach, describe, expect, it, vi } from "vitest"

import {
  ASK_HENGO_HREF,
  ASK_HENGO_LABEL,
  aiCoachItem,
  allNavItems,
  askHengoItem,
  isAiOnlyHref,
  comingSoonItems,
  getActiveNavItem,
  getActiveTab,
  getSectionForPath,
  isMoreRoute,
  isNavigationItemActive,
  linkPath,
  memoryHubItem,
  mobileNavItems,
  moreNavItems,
  navItem,
  navSections,
  primarySections,
  sectionRoutePrefixes,
  shippedItems,
  todayItem,
  toolNavItems,
  workspaceNavItems,
  workspaceTabs,
  type NavItem,
} from "./navigation"

function active(pathname: string, id: string, search?: string) {
  return isNavigationItemActive({ pathname, searchParams: search, item: navItem(id) })
}

describe("nav model integrity", () => {
  it("gives every item a unique stable id", () => {
    const ids = allNavItems.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("exposes the agreed top-level sections in order", () => {
    expect(navSections.map((s) => s.id)).toEqual([
      "today",
      "learn",
      "plan",
      "grow",
      "memory",
      "apps",
      "ai",
    ])
  })

  // Notes is retired by default (NEXT_PUBLIC_FEATURE_NOTES unset), so the
  // "memory" workspace is Memory. The flag-on shape is covered at the end.
  it("labels the sections as the seven H-Space workspaces", () => {
    expect(navSections.map((s) => s.label)).toEqual([
      "Overview",
      "Learning",
      "Planner",
      "Growth",
      "Memory",
      "My Apps",
      "Ask Hengo",
    ])
  })

  it("keeps Today out of the primary section list (rendered on its own)", () => {
    expect(primarySections.map((s) => s.id)).not.toContain("today")
  })

  it("leads Learning with its three tabs, keeping every older id", () => {
    const learn = navSections.find((s) => s.id === "learn")!
    expect(learn.items.slice(0, 3).map((i) => [i.id, i.href, i.label])).toEqual([
      ["learn-hub", "/learn", "Today"],
      ["learn-vocab", "/vocab", "Library"],
      ["learn-korean-coach", "/korean-coach", "Speak"],
    ])
    // Stored nav ids never change; merged pages point at their new home.
    for (const [id, href] of [
      ["learn-practice", "/learn"],
      ["learn-phrasebook", "/vocab?type=phrases"],
      ["learn-foundations", "/vocab?type=grammar"],
      ["learn-reading", "/vocab?type=reading"],
      ["learn-listening", "/korean-coach?section=listening"],
      ["learn-scenarios", "/korean-coach?section=scenarios"],
      ["learn-interview", "/korean-coach?section=exam"],
    ]) {
      expect(navItem(id).href).toBe(href)
    }
  })

  it("represents /home as the global Overview destination", () => {
    expect(todayItem).toMatchObject({ href: "/home", label: "Overview" })
  })

  it("keeps every previously shipped route reachable", () => {
    const hrefs = allNavItems.map((i) => i.href)
    for (const href of [
      "/home",
      "/vocab",
      "/learn",
      "/vocab?type=phrases",
      "/vocab?type=grammar",
      "/vocab?type=reading",
      "/vocab?type=mistakes",
      "/korean-coach",
      "/korean-coach?section=listening",
      "/korean-coach?section=scenarios",
      "/korean-coach?section=exam",
      "/goals/overview",
      "/goals",
      "/goals/tasks",
      "/goals/calendar",
      "/roadmap",
      "/inbox",
      "/growth/habits",
      "/growth/journal",
      "/growth/journal?template=morning",
      "/growth/recovery",
      "/progress",
      "/progress?tab=achievements",
      "/progress?tab=timeline",
      "/progress?part=korean",
      "/ask-hengo/memories",
      "/chat",
      "/chat?mode=analyze",
      "/chat?mode=generate",
      "/chat?mode=corrections",
      "/chat?mode=memory",
      "/settings",
      "/apps",
      "/vault",
    ]) {
      expect(hrefs).toContain(href)
    }
  })

  it("has no Notes entry anywhere while Notes is retired", () => {
    expect(allNavItems.some((i) => linkPath(i.href).startsWith("/notes"))).toBe(false)
    expect(allNavItems.some((i) => i.id === "memory-notes")).toBe(false)
    expect(() => navItem("memory-notes")).toThrow()
    expect(moreNavItems.some((i) => i.href === "/notes")).toBe(false)
    expect(workspaceNavItems.some((i) => i.href === "/notes")).toBe(false)
  })

  it("has no separate Account nav item — /account is a legacy alias for Settings, not a distinct destination", () => {
    expect(allNavItems.some((i) => i.id === "account")).toBe(false)
    expect(allNavItems.some((i) => i.href === "/account")).toBe(false)
  })
})

describe("pathname active matching", () => {
  it("matches an exact pathname", () => {
    expect(active("/goals", "goals-goals")).toBe(true)
    expect(active("/vocab", "learn-vocab")).toBe(true)
  })

  it("does not match an unrelated pathname", () => {
    expect(active("/vocab", "goals-goals")).toBe(false)
  })

  it("does not match a pathname that merely shares a prefix string", () => {
    // "/goalsomething" must not activate "/goals"
    expect(
      isNavigationItemActive({ pathname: "/goalsomething", item: navItem("goals-goals") }),
    ).toBe(false)
  })

  it("never marks a Coming Soon item active", () => {
    expect(active("/growth/focus", "growth-deep-work")).toBe(false)
  })
})

describe("nested route active matching", () => {
  it("activates Goals for /goals/create and /goals/[id]", () => {
    expect(active("/goals/create", "goals-goals")).toBe(true)
    expect(active("/goals/abc-123", "goals-goals")).toBe(true)
  })

  it("activates Habits for /growth/habits/[id]", () => {
    expect(active("/growth/habits/h1", "growth-habits")).toBe(true)
  })

  it("activates Recovery for /growth/recovery/pause", () => {
    expect(active("/growth/recovery/pause", "growth-recovery")).toBe(true)
  })

  it("lets a more specific sibling win over its parent prefix", () => {
    expect(active("/goals/calendar", "goals-calendar")).toBe(true)
    expect(active("/goals/calendar", "goals-goals")).toBe(false)
  })

  it("keeps Today pinned to /home only", () => {
    expect(active("/home", "today")).toBe(true)
    expect(active("/home/anything", "today")).toBe(false)
  })
})

describe("query-aware AI active matching", () => {
  const modes = ["ai-chat", "ai-analyze", "ai-generate", "ai-corrections"]

  function activeAiIds(search?: string) {
    return modes.filter((id) => active("/chat", id, search))
  }

  it("activates plain Chat when no mode is present", () => {
    expect(activeAiIds()).toEqual(["ai-chat"])
    expect(activeAiIds("")).toEqual(["ai-chat"])
  })

  it("activates only Analyze for ?mode=analyze", () => {
    expect(activeAiIds("mode=analyze")).toEqual(["ai-analyze"])
  })

  it("activates only Generate for ?mode=generate", () => {
    expect(activeAiIds("mode=generate")).toEqual(["ai-generate"])
  })

  it("activates only Corrections for ?mode=corrections", () => {
    expect(activeAiIds("mode=corrections")).toEqual(["ai-corrections"])
  })

  it("activates nothing extra for an unknown mode", () => {
    expect(activeAiIds("mode=unknown")).toEqual([])
  })

  it("accepts URLSearchParams as well as a raw string", () => {
    const params = new URLSearchParams({ mode: "analyze" })
    expect(
      isNavigationItemActive({
        pathname: "/chat",
        searchParams: params,
        item: navItem("ai-analyze"),
      }),
    ).toBe(true)
    expect(
      isNavigationItemActive({ pathname: "/chat", searchParams: params, item: aiCoachItem }),
    ).toBe(false)
  })

  it("accepts a plain object", () => {
    expect(
      isNavigationItemActive({
        pathname: "/chat",
        searchParams: { mode: "generate" },
        item: navItem("ai-generate"),
      }),
    ).toBe(true)
  })
})

describe("section (workspace) selection", () => {
  it("maps routes to their owning section", () => {
    expect(getSectionForPath("/practice")?.id).toBe("learn")
    expect(getSectionForPath("/goals/create")?.id).toBe("plan")
    expect(getSectionForPath("/growth")?.id).toBe("grow")
    expect(getSectionForPath("/growth/recovery")?.id).toBe("grow")
    expect(getSectionForPath("/statistics")?.id).toBe("grow")
    expect(getSectionForPath("/ask-hengo/memories")?.id).toBe("memory")
    expect(getSectionForPath("/chat", "mode=memory")?.id).toBe("ai")
    // Retired Notes has no owning section (its routes redirect to /inbox).
    expect(getSectionForPath("/notes")).toBeUndefined()
    expect(getSectionForPath("/timeline")?.id).toBe("memory")
    expect(getSectionForPath("/progress", "tab=timeline")?.id).toBe("grow")
    expect(getSectionForPath("/progress", "part=korean")?.id).toBe("grow")
    expect(getSectionForPath("/history")?.id).toBe("learn")
    expect(getSectionForPath("/apps")?.id).toBe("apps")
    expect(getSectionForPath("/inbox")?.id).toBe("plan")
    expect(getSectionForPath("/chat")?.id).toBe("ai")
    expect(getSectionForPath("/home")?.id).toBe("today")
  })

  it("returns undefined for routes outside every section", () => {
    expect(getSectionForPath("/settings")).toBeUndefined()
  })

  it("resolves the active item for header titles", () => {
    expect(getActiveNavItem("/progress")?.label).toBe("Progress")
    expect(getActiveNavItem("/growth/journal", "template=weekly")?.label).toBe("Reflect")
    expect(getActiveNavItem("/chat", "mode=corrections")?.label).toBe("Corrections")
  })

  it("gives every primary section a route prefix list for last-visited tracking", () => {
    expect(Object.keys(sectionRoutePrefixes).sort()).toEqual([
      "ai",
      "apps",
      "grow",
      "learn",
      "memory",
      "plan",
    ])
    expect(sectionRoutePrefixes.ai).toContain("/chat")
  })
})

describe("global sidebar: workspaces and tools", () => {
  it("lists the four everyday destinations in order: Home, Planner, Finance, Learning", () => {
    expect(workspaceNavItems.map((i) => i.label)).toEqual([
      "Overview",
      "Planner",
      "Finance",
      "Learning",
    ])
    // Planner lands on Tasks and Learning on Today (the daily mission first).
    expect(workspaceNavItems.map((i) => i.href)).toEqual([
      "/home",
      "/goals/tasks",
      "/finance",
      "/learn",
    ])
  })

  it("has no primary entry for Memory, Growth, My Apps or Ask Hengo", () => {
    const hrefs = [...workspaceNavItems, ...toolNavItems].map((i) => i.href)
    for (const route of ["/ask-hengo/memories", "/growth", "/apps", "/vault", "/chat"]) {
      expect(hrefs).not.toContain(route)
    }
  })

  it("lists only Settings as a tool — the assistant has no primary entry", () => {
    expect(toolNavItems.map((i) => i.label)).toEqual(["Settings"])
    expect(toolNavItems.map((i) => i.href)).toEqual(["/settings"])
  })

  it("never puts a secondary Planner or Learning page in the global sidebar", () => {
    const hrefs = [...workspaceNavItems, ...toolNavItems].map((i) => i.href)
    for (const child of ["/goals/calendar", "/goals/overview", "/vocab", "/timeline"]) {
      expect(hrefs).not.toContain(child)
    }
  })

  it("gives sidebar entries ids that never collide with the registry", () => {
    const registryIds = new Set(allNavItems.map((i) => i.id))
    for (const item of workspaceNavItems.filter((i) => i.id !== "nav-today")) {
      expect(registryIds.has(item.id)).toBe(false)
    }
  })

  it("keeps each sidebar destination lit on its routes", () => {
    const cases: [string, string, string?][] = [
      ["/home", "nav-today"],
      ["/goals/calendar", "nav-plan"],
      ["/goals/abc-123", "nav-plan"],
      ["/inbox", "nav-plan"],
      ["/roadmap", "nav-plan"],
      ["/goals/tasks", "nav-plan"],
      ["/goals/overview", "nav-plan"],
      ["/vocab", "nav-learn"],
      ["/learn", "nav-learn"],
      ["/history", "nav-learn"],
      ["/phrasebook", "nav-learn", "mode=reading"],
      ["/finance", "nav-finance"],
      ["/finance/review", "nav-finance"],
      ["/settings/reminders", "settings"],
    ]
    const entries = [...workspaceNavItems, ...toolNavItems]
    for (const [pathname, id, search] of cases) {
      const lit = entries.filter((item) =>
        isNavigationItemActive({ pathname, searchParams: search, item }),
      )
      expect(
        lit.map((i) => i.id),
        `${pathname}?${search ?? ""}`,
      ).toEqual([id])
    }
  })

  it("lights no primary entry on routes outside the everyday workspaces", () => {
    const entries = [...workspaceNavItems, ...toolNavItems]
    for (const pathname of ["/ask-hengo/memories", "/timeline", "/growth", "/vault", "/chat"]) {
      const lit = entries.filter((item) => isNavigationItemActive({ pathname, item }))
      expect(lit, pathname).toEqual([])
    }
  })

  it("keeps Overview pinned to /home", () => {
    const overview = workspaceNavItems[0]
    expect(isNavigationItemActive({ pathname: "/home/anything", item: overview })).toBe(false)
  })
})

describe("workspace tabs (secondary navigation)", () => {
  const ids = (items: NavItem[] | undefined) => (items ?? []).map((i) => i.id)

  it("gives the Planner Tasks · Goals · Calendar · Inbox, keeping Overview as a route", () => {
    expect(workspaceTabs.plan!.map((i) => i.label)).toEqual(["Tasks", "Goals", "Calendar", "Inbox"])
    // No longer tabs, still registered: titles, Quick Switcher, bookmarks.
    expect(getActiveNavItem("/goals/calendar")?.id).toBe("goals-calendar")
    expect(getActiveNavItem("/goals/overview")?.id).toBe("goals-overview")
  })

  it("gives Memory, Growth and My Apps their pages", () => {
    // Timeline is a Progress tab since 2026-12-10.
    expect(ids(workspaceTabs.memory)).toEqual(["memory-hub"])
    expect(ids(workspaceTabs.grow)).toEqual([
      "growth-habits",
      "growth-journal",
      "growth-recovery",
      "grow-progress",
    ])
    expect(workspaceTabs.grow!.map((i) => i.label)).toEqual([
      "Habits",
      "Reflect",
      "Recovery",
      "Progress",
    ])
    expect(ids(workspaceTabs.apps)).toEqual(["apps-catalog", "apps-vault"])
    expect(navItem("apps-luyra")).toMatchObject({
      href: "/finance",
      label: "Finance",
    })
  })

  it("has exactly one Finance entry, findable as finance or money", () => {
    const finance = allNavItems.filter(
      (i) => i.href === "/finance" || i.href.startsWith("/finance/"),
    )
    expect(finance.map((i) => i.id)).toEqual(["apps-luyra"])
    const terms = [finance[0].label, finance[0].description ?? "", ...(finance[0].keywords ?? [])]
      .join(" ")
      .toLowerCase()
    for (const query of ["finance", "money", "budget"]) {
      expect(terms).toContain(query)
    }
    // The old app name is no longer shown or searchable.
    expect(terms).not.toContain("luyra")
    // Finance is a direct phone tab.
    expect(mobileNavItems[2].id).toBe("nav-finance")
    expect(mobileNavItems[2].href).toBe("/finance")
  })

  it("only uses registered routes, each inside its own workspace", () => {
    for (const [sectionId, tabs] of Object.entries(workspaceTabs)) {
      for (const tab of tabs!) {
        expect(allNavItems).toContain(tab)
        if (!tab.href.startsWith("http")) {
          expect(getSectionForPath(linkPath(tab.href))?.id).toBe(sectionId)
        }
      }
    }
  })

  it("picks exactly one active tab even where prefixes overlap", () => {
    const plan = workspaceTabs.plan!
    expect(getActiveTab(plan, "/goals/tasks")?.id).toBe("goals-tasks")
    // Calendar is its own tab, so it does not light Goals.
    expect(getActiveTab(plan, "/goals/calendar")?.id).toBe("goals-calendar")
    expect(getActiveTab(plan, "/goals")?.id).toBe("goals-goals")
    expect(getActiveTab(plan, "/goals/abc-123")?.id).toBe("goals-goals")
    expect(getActiveTab(plan, "/inbox")?.id).toBe("plan-inbox")
    const grow = workspaceTabs.grow!
    expect(getActiveTab(grow, "/growth/habits")?.id).toBe("growth-habits")
    expect(getActiveTab(grow, "/growth/habits/abc-123")?.id).toBe("growth-habits")
    expect(getActiveTab(grow, "/growth/journal")?.id).toBe("growth-journal")
    // Recovery is a tab; its Plan and Insights screens keep it lit.
    for (const route of [
      "/growth/recovery",
      "/growth/recovery/plan",
      "/growth/recovery/insights",
      "/growth/recovery/abc-123",
    ]) {
      expect(getActiveTab(grow, route)?.id, route).toBe("growth-recovery")
    }
    expect(getActiveTab(grow, "/progress")?.id).toBe("grow-progress")
  })

  it("gives Learning three tabs and always lights the one that owns the page", () => {
    const learn = workspaceTabs.learn!
    expect(learn.map((i) => i.label)).toEqual(["Today", "Library", "Speak"])
    const cases: Array<[string, string]> = [
      ["/learn", "learn-hub"],
      ["/vocab", "learn-vocab"],
      ["/learn/lesson-1", "learn-vocab"],
      ["/phrasebook/practice", "learn-vocab"],
      ["/phrasebook/abc", "learn-vocab"],
      ["/reading/unit-1", "learn-vocab"],
      ["/korean-coach", "learn-korean-coach"],
      ["/korean-coach/practice/abc", "learn-korean-coach"],
      ["/korean-coach/history", "learn-korean-coach"],
      ["/interview/script", "learn-korean-coach"],
    ]
    for (const [path, id] of cases) {
      expect(getActiveTab(learn, path)?.id, path).toBe(id)
    }
    // Tabs match without search params, so every chip and section keeps its tab lit.
    expect(getActiveTab(learn, "/vocab", "type=mistakes")?.id).toBe("learn-vocab")
    expect(getActiveTab(learn, "/korean-coach", "section=exam")?.id).toBe("learn-korean-coach")
    // History has no tab; it is in Today's Library list.
    expect(getActiveTab(learn, "/history")).toBeUndefined()
  })
})

describe("mobile bottom bar + More", () => {
  it("has Home · Planner · Finance · Learning before the More trigger, in the sidebar's order", () => {
    expect(mobileNavItems.map((i) => i.shortLabel ?? i.label)).toEqual([
      "Home",
      "Planner",
      "Finance",
      "Learning",
    ])
    expect(mobileNavItems).toEqual(workspaceNavItems)
  })

  it("lists one row per workspace without a tab, then Settings, in the More sheet", () => {
    expect(moreNavItems.map((i) => i.label)).toEqual([
      "Memory",
      "Growth",
      "My Apps",
      "Ask Hengo",
      "Settings",
    ])
    expect(moreNavItems.map((i) => linkPath(i.href))).toEqual([
      "/ask-hengo/memories",
      "/growth/habits",
      "/apps",
      "/chat",
      "/settings",
    ])
  })

  it("lights the More-sheet workspace row on that workspace's routes only", () => {
    const row = (label: string) => moreNavItems.find((i) => i.label === label)!
    const lit = (pathname: string, label: string, searchParams?: string) =>
      isNavigationItemActive({ pathname, searchParams, item: row(label) })
    expect(lit("/ask-hengo/memories", "Memory")).toBe(true)
    expect(lit("/growth/habits", "Growth")).toBe(true)
    expect(lit("/progress", "Growth", "tab=timeline")).toBe(true)
    expect(lit("/progress", "Memory", "tab=timeline")).toBe(false)
    expect(lit("/vault", "My Apps")).toBe(true)
    expect(lit("/apps", "My Apps")).toBe(true)
    // Finance has its own tab: the My Apps row stays dark there.
    expect(lit("/finance", "My Apps")).toBe(false)
    expect(lit("/finance/transactions", "My Apps")).toBe(false)
    expect(lit("/chat", "Ask Hengo", "mode=memory")).toBe(true)
  })

  it("lights exactly one tab on tab-owned routes and More nowhere there", () => {
    for (const route of [
      "/home",
      "/goals/calendar",
      "/inbox",
      "/learn",
      "/vocab",
      "/history",
      "/finance/transactions",
    ]) {
      const lit = mobileNavItems.filter((item) => isNavigationItemActive({ pathname: route, item }))
      expect(lit, route).toHaveLength(1)
      expect(isMoreRoute(route)).toBe(false)
    }
  })

  it("lights More on routes no tab owns", () => {
    for (const route of [
      "/apps",
      "/vault",
      "/timeline",
      "/ask-hengo/memories",
      "/growth",
      "/progress",
      "/settings",
    ]) {
      expect(isMoreRoute(route), route).toBe(true)
    }
    expect(isMoreRoute("/chat")).toBe(true)
    expect(isMoreRoute("/chat", "mode=memory")).toBe(true)
  })

  it("gives every workspace a phone entry: a tab or a More-sheet row", () => {
    const phoneEntries = [...mobileNavItems, ...moreNavItems]
    for (const section of navSections) {
      if (shippedItems(section.items).length === 0) continue
      const reached = phoneEntries.some(
        (item) =>
          item.match?.sectionId === section.id || linkPath(item.href) === linkPath(section.href),
      )
      expect(reached, section.id).toBe(true)
    }
  })

  it("shippedItems / comingSoonItems partition a list", () => {
    const grow = navSections.find((s) => s.id === "grow")!.items
    expect(shippedItems(grow).length + comingSoonItems(grow).length).toBe(grow.length)
  })
})

describe("Ask Hengo routes", () => {
  it("keeps Chat, Analyze, Generate and Corrections as real hub-child routes", () => {
    for (const id of ["ai-chat", "ai-analyze", "ai-generate", "ai-corrections"]) {
      const item = navItem(id)
      expect(item.showInSidebar).toBe(false)
      expect(allNavItems).toContain(item)
    }
  })

  it("keeps /chat resolving to General chat for bookmarks and the Quick Switcher", () => {
    expect(ASK_HENGO_LABEL).toBe("Ask Hengo")
    expect(ASK_HENGO_HREF).toBe("/chat")
    expect(getActiveNavItem(ASK_HENGO_HREF)?.id).toBe("ai-chat")
    expect(navSections.find((s) => s.id === "ai")?.label).toBe("Ask Hengo")
  })

  it("has no sidebar or rail entry for the assistant, and one More-sheet row on phones", () => {
    for (const item of [...workspaceNavItems, ...toolNavItems]) {
      expect(linkPath(item.href)).not.toBe("/chat")
    }
    expect(moreNavItems.filter((i) => linkPath(i.href) === "/chat")).toHaveLength(1)
  })

  it("resolves General chat, Search my workspace and the tools by title", () => {
    expect(getActiveNavItem("/chat")?.label).toBe("General chat")
    expect(getActiveNavItem("/chat", "mode=memory")?.label).toBe("Search my workspace")
    expect(getActiveNavItem("/chat", "mode=analyze")?.label).toBe("Analyze")
    expect(getActiveNavItem("/chat", "mode=generate")?.label).toBe("Generate")
  })

  it("separates browsing Memories from asking Hengo", () => {
    expect(memoryHubItem.href).toBe("/ask-hengo/memories")
    expect(askHengoItem.href).toBe("/chat?mode=memory")
  })

  it("puts Search my workspace next to General chat, active only for ?mode=memory", () => {
    const ai = navSections.find((s) => s.id === "ai")!
    expect(ai.items.map((i) => i.id).slice(0, 2)).toEqual(["ai-chat", "memory-ask-hengo"])
    expect(active("/chat", "memory-ask-hengo", "mode=memory")).toBe(true)
    expect(active("/chat", "ai-chat", "mode=memory")).toBe(false)
    expect(active("/chat", "memory-ask-hengo")).toBe(false)
  })
})

describe("workspace registry details", () => {
  it("groups Memories and Timeline under Memory while Notes is retired", () => {
    const memory = navSections.find((s) => s.id === "memory")!
    expect(memory).toMatchObject({ label: "Memory", href: "/ask-hengo/memories" })
    expect(memory.items.map((i) => i.id)).toEqual(["memory-hub", "review-timeline"])
    expect(navItem("review-timeline").href).toBe("/progress?tab=timeline")
  })

  it("opens Growth on Habits and keeps the old Growth ids pointing at their new homes", () => {
    const grow = navSections.find((s) => s.id === "grow")!
    expect(grow.href).toBe("/growth/habits")
    // /growth is a redirect stub; its item stays registered for old links.
    expect(getActiveNavItem("/growth")?.id).toBe("growth-hub")
    expect(navItem("growth-hub").href).toBe("/growth/habits")
    expect(getActiveNavItem("/growth/habits")?.label).toBe("Habits")
    expect(getActiveNavItem("/growth/journal")?.label).toBe("Reflect")
    expect(navItem("review-hub").href).toBe("/growth/journal?template=morning")
    expect(navItem("review-achievements").href).toBe("/progress?tab=achievements")
    expect(navItem("review-statistics").href).toBe("/progress")
    for (const route of ["/review/morning", "/achievements", "/statistics"]) {
      expect(getSectionForPath(route)?.id).toBe("grow")
    }
    expect(getActiveNavItem("/progress")?.label).toBe("Progress")
  })

  it("files Korean correction History under Learning, with its page in Progress", () => {
    expect(getSectionForPath("/history")?.id).toBe("learn")
    expect(getActiveNavItem("/history")?.label).toBe("History")
    expect(navItem("history-hub").href).toBe("/progress?part=korean")
    expect(getActiveNavItem("/timeline")?.label).toBe("Timeline")
  })

  it("lists H-Vault as an internal app in My Apps", () => {
    const apps = navSections.find((s) => s.id === "apps")!
    expect(apps).toMatchObject({ label: "My Apps", href: "/apps" })
    expect(apps.items.map((i) => i.href)).toEqual(["/apps", "/vault", "/finance"])
    expect(getSectionForPath("/vault")?.id).toBe("apps")
    expect(getActiveNavItem("/vault")?.label).toBe("H-Vault")
    // /vault doesn't share /apps' prefix, so My Apps itself stays inactive there.
    expect(getActiveNavItem("/apps")?.label).toBe("My Apps")
  })

  it("makes H-Vault discoverable by the Quick Switcher's search terms", () => {
    const vault = navItem("apps-vault")
    const terms = [vault.label, vault.description ?? "", ...(vault.keywords ?? [])]
      .join(" ")
      .toLowerCase()
    for (const query of ["vault", "accounts", "username", "bitwarden"]) {
      expect(terms).toContain(query)
    }
  })

  it("keeps every Korean route inside Learning, with specific titles", () => {
    for (const route of [
      "/learn",
      "/practice",
      "/korean-coach",
      "/vocab",
      "/phrasebook",
      "/listening",
      "/scenarios",
      "/interview",
      "/learn/lesson-1",
    ]) {
      expect(getSectionForPath(route)?.id, route).toBe("learn")
    }
    expect(getActiveNavItem("/learn")?.label).toBe("Today")
    expect(getActiveNavItem("/vocab", { type: "reading" })?.label).toBe("Library")
    expect(getActiveNavItem("/korean-coach", { section: "exam" })?.label).toBe("Speak")
    expect(getActiveNavItem("/interview/script")?.label).toBe("Speak")
  })

  it("resolves Planner titles, and keeps Inbox in the Planner", () => {
    expect(getActiveNavItem("/goals")?.label).toBe("Goals")
    expect(getActiveNavItem("/goals/overview")?.label).toBe("Overview")
    expect(getActiveNavItem("/goals/tasks")?.label).toBe("Tasks")
    expect(getActiveNavItem("/goals/calendar")?.label).toBe("Calendar")
    expect(getActiveNavItem("/inbox")?.label).toBe("Inbox")
    expect(getSectionForPath("/inbox")?.id).toBe("plan")
  })

  it("no longer has a standalone Dashboard nav entry", () => {
    expect(allNavItems.some((i) => i.id === "goals-dashboard")).toBe(false)
    expect(allNavItems.some((i) => i.label === "Dashboard")).toBe(false)
  })

  it("leaves every route registered and reachable by URL", () => {
    for (const route of [
      "/goals/tasks",
      "/roadmap",
      "/growth/recovery",
      "/achievements",
      "/review/morning",
      "/ask-hengo/memories",
      "/scenarios",
      "/settings",
    ]) {
      expect(getActiveNavItem(route), route).toBeDefined()
    }
    expect(getActiveNavItem("/chat", "mode=analyze")).toBeDefined()
    expect(getActiveNavItem("/chat", "mode=generate")).toBeDefined()
  })
})

describe("/home stays inside the app shell", () => {
  it("is a first-class nav destination", () => {
    expect(mobileNavItems[0].href).toBe("/home")
    expect(navSections.find((s) => s.id === "today")!.items).toContain(todayItem)
  })

  it("resolves a section and a title for /home like any other route", () => {
    expect(getSectionForPath("/home")?.label).toBe("Overview")
    expect(getActiveNavItem("/home")?.label).toBe("Overview")
  })
})

// NEXT_PUBLIC_FEATURE_NOTES is read once at module load (Next inlines it at
// build time), so the flag-on shape needs a fresh copy of the module.
describe("with Notes turned back on (NEXT_PUBLIC_FEATURE_NOTES=true)", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  async function loadWithNotes() {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_NOTES", "true")
    vi.resetModules()
    return import("./navigation")
  }

  it("restores the Notes workspace, its tab, and the Notes mobile tab", async () => {
    const nav = await loadWithNotes()
    const memory = nav.navSections.find((s) => s.id === "memory")!
    expect(memory).toMatchObject({ label: "Notes", href: "/notes" })
    expect(memory.items.map((i) => i.id)).toEqual(["memory-notes", "memory-hub", "review-timeline"])
    expect(nav.workspaceTabs.memory?.map((i) => i.id)).toEqual(["memory-notes", "memory-hub"])
    expect(nav.workspaceNavItems.map((i) => i.label)).toContain("Notes")
    expect(nav.mobileNavItems.map((i) => i.shortLabel ?? i.label)).toEqual([
      "Home",
      "Planner",
      "Finance",
      "Notes",
    ])
    expect(nav.moreNavItems.map((i) => i.label)).toEqual([
      "Learning",
      "Growth",
      "My Apps",
      "Ask Hengo",
      "Settings",
    ])
  })

  it("makes /notes routes findable and lit again", async () => {
    const nav = await loadWithNotes()
    expect(nav.allNavItems.map((i) => i.href)).toContain("/notes")
    expect(nav.getSectionForPath("/notes")?.id).toBe("memory")
    for (const route of ["/notes", "/notes/projects/abc-123", "/timeline"]) {
      const lit = nav.mobileNavItems.filter((item) =>
        nav.isNavigationItemActive({ pathname: route, item }),
      )
      expect(
        lit.map((i) => i.id),
        route,
      ).toEqual(["nav-memory"])
    }
  })
})

describe("isAiOnlyHref (links hidden while AI is off)", () => {
  it("marks the assistant, AI listening and voice practice as AI-only", () => {
    for (const href of [
      "/chat",
      "/chat?mode=analyze",
      "/chat?mode=generate",
      "/chat?mode=memory",
      "/ask-hengo",
      "/korean-coach",
      "/korean-coach?section=listening",
      "/korean-coach?section=scenarios",
      "/listening",
      "/scenarios",
      "/korean-coach/listening",
      "/korean-coach/practice/standup",
      "/phrasebook/practice?mode=speak",
      "/phrasebook/practice?mode=work&phraseId=1",
    ]) {
      expect(isAiOnlyHref(href), href).toBe(true)
    }
  })

  it("keeps saved corrections, Memory and the non-AI practice pages", () => {
    for (const href of [
      "/chat?mode=corrections",
      "/ask-hengo/memories",
      "/korean-coach?section=exam",
      "/korean-coach/history",
      "/vocab?type=mistakes",
      "/phrasebook/practice?mode=learn",
      "/phrasebook/practice?mode=listen",
      "/vocab",
      "/home",
    ]) {
      expect(isAiOnlyHref(href), href).toBe(false)
    }
  })
})
