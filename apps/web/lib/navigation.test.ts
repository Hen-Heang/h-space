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
  secondaryNavItems,
  sectionRoutePrefixes,
  shippedItems,
  todayItem,
  toolNavItems,
  workspaceNavItems,
  workspaceTabs,
  type NavItem,
} from "./navigation"
import * as navigationModule from "./navigation"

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
  // Hengo V2 (2026-12-26) renamed four of them; the ids above are unchanged.
  it("labels the sections Home, Learn, Goals, Insights, Memory, My Apps, Ask Hengo", () => {
    expect(navSections.map((s) => s.label)).toEqual([
      "Home",
      "Learn",
      "Goals",
      "Insights",
      "Memory",
      "My Apps",
      "Ask Hengo",
    ])
  })

  it("lands Goals on /goals and Insights on /insights", () => {
    expect(Object.fromEntries(navSections.map((s) => [s.id, s.href]))).toEqual({
      today: "/home",
      learn: "/learn",
      plan: "/goals",
      grow: "/insights",
      memory: "/ask-hengo/memories",
      apps: "/apps",
      ai: "/chat",
    })
  })

  it("keeps Today out of the primary section list (rendered on its own)", () => {
    expect(primarySections.map((s) => s.id)).not.toContain("today")
  })

  it("leads Learn with its three tabs, keeping every older id", () => {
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

  it("represents /home as the global Home destination", () => {
    expect(todayItem).toMatchObject({ href: "/home", label: "Home", shortLabel: "Home" })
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
      "/insights",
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
      "/finance",
    ]) {
      expect(hrefs).toContain(href)
    }
  })

  it("has no Notes entry anywhere while Notes is retired", () => {
    expect(allNavItems.some((i) => linkPath(i.href).startsWith("/notes"))).toBe(false)
    expect(allNavItems.some((i) => i.id === "memory-notes")).toBe(false)
    expect(() => navItem("memory-notes")).toThrow()
    expect(moreNavItems.some((i) => i.href === "/notes")).toBe(false)
    expect(secondaryNavItems.some((i) => i.href === "/notes")).toBe(false)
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
    expect(getSectionForPath("/insights")?.id).toBe("grow")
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
    // Finance has no primary entry, but it still belongs to My Apps.
    expect(getSectionForPath("/finance/transactions")?.id).toBe("apps")
    expect(getSectionForPath("/inbox")?.id).toBe("plan")
    expect(getSectionForPath("/chat")?.id).toBe("ai")
    expect(getSectionForPath("/home")?.id).toBe("today")
  })

  it("returns undefined for routes outside every section", () => {
    expect(getSectionForPath("/settings")).toBeUndefined()
  })

  it("resolves the active item for header titles", () => {
    expect(getActiveNavItem("/progress")?.label).toBe("Progress")
    expect(getActiveNavItem("/insights")?.label).toBe("This week")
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
    expect(sectionRoutePrefixes.grow).toContain("/insights")
    expect(sectionRoutePrefixes.apps).toContain("/finance")
  })
})

describe("global sidebar: workspaces and tools", () => {
  it("lists the four destinations in order: Home, Goals, Learn, Insights", () => {
    expect(workspaceNavItems.map((i) => i.id)).toEqual([
      "nav-today",
      "nav-plan",
      "nav-learn",
      "nav-grow",
    ])
    expect(workspaceNavItems.map((i) => i.label)).toEqual(["Home", "Goals", "Learn", "Insights"])
    // Goals lands on the goals themselves, Learn on Today (the daily mission
    // first) and Insights on the week.
    expect(workspaceNavItems.map((i) => i.href)).toEqual(["/home", "/goals", "/learn", "/insights"])
  })

  it("has no primary entry for Finance, Memory, My Apps or Ask Hengo", () => {
    const entries = [...workspaceNavItems, ...toolNavItems]
    const hrefs = entries.map((i) => i.href)
    for (const route of ["/finance", "/ask-hengo/memories", "/apps", "/vault", "/chat"]) {
      expect(hrefs).not.toContain(route)
    }
    for (const id of ["nav-finance", "nav-memory", "nav-apps", "nav-ai"]) {
      expect(entries.map((i) => i.id)).not.toContain(id)
    }
  })

  it("lists only Settings as a tool — the assistant has no primary entry", () => {
    expect(toolNavItems.map((i) => i.id)).toEqual(["settings"])
    expect(toolNavItems.map((i) => i.label)).toEqual(["Settings"])
    expect(toolNavItems.map((i) => i.href)).toEqual(["/settings"])
  })

  it("never puts a secondary Goals, Learn or Insights page in the global sidebar", () => {
    const hrefs = [...workspaceNavItems, ...toolNavItems].map((i) => i.href)
    for (const child of [
      "/goals/tasks",
      "/goals/calendar",
      "/goals/overview",
      "/inbox",
      "/vocab",
      "/progress",
      "/growth/habits",
      "/timeline",
    ]) {
      expect(hrefs).not.toContain(child)
    }
  })

  it("gives sidebar entries ids that never collide with the registry", () => {
    const registryIds = new Set(allNavItems.map((i) => i.id))
    for (const item of workspaceNavItems) {
      expect(registryIds.has(item.id), item.id).toBe(false)
    }
  })

  it("keeps each sidebar destination lit on its routes", () => {
    const cases: [string, string, string?][] = [
      ["/home", "nav-today"],
      ["/goals", "nav-plan"],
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
      ["/insights", "nav-grow"],
      ["/progress", "nav-grow"],
      ["/progress", "nav-grow", "tab=timeline"],
      ["/growth", "nav-grow"],
      ["/growth/habits", "nav-grow"],
      ["/growth/journal", "nav-grow"],
      ["/growth/recovery", "nav-grow"],
      ["/growth/recovery/insights", "nav-grow"],
      ["/statistics", "nav-grow"],
      ["/review/morning", "nav-grow"],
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

  it("lights no primary entry on Finance, Memory, My Apps or assistant routes", () => {
    const entries = [...workspaceNavItems, ...toolNavItems]
    const cases: [string, string?][] = [
      ["/finance"],
      ["/finance/transactions"],
      ["/finance/review"],
      ["/ask-hengo/memories"],
      ["/timeline"],
      ["/apps"],
      ["/vault"],
      ["/chat"],
      ["/chat", "mode=memory"],
    ]
    for (const [pathname, search] of cases) {
      const lit = entries.filter((item) =>
        isNavigationItemActive({ pathname, searchParams: search, item }),
      )
      expect(lit, `${pathname}?${search ?? ""}`).toEqual([])
    }
  })

  it("keeps Home pinned to /home", () => {
    const home = workspaceNavItems[0]
    expect(home.id).toBe("nav-today")
    expect(isNavigationItemActive({ pathname: "/home", item: home })).toBe(true)
    expect(isNavigationItemActive({ pathname: "/home/anything", item: home })).toBe(false)
  })
})

describe("workspace tabs (secondary navigation)", () => {
  const ids = (items: NavItem[] | undefined) => (items ?? []).map((i) => i.id)

  it("gives Goals two tabs, Goals · Tasks", () => {
    expect(ids(workspaceTabs.plan)).toEqual(["goals-goals", "goals-tasks"])
    expect(workspaceTabs.plan!.map((i) => i.label)).toEqual(["Goals", "Tasks"])
    expect(workspaceTabs.plan!.map((i) => i.href)).toEqual(["/goals", "/goals/tasks"])
  })

  it("hides Calendar, Inbox and Overview from the Goals tabs without deleting them", () => {
    const tabIds = ids(workspaceTabs.plan)
    const hidden: [string, string, string][] = [
      ["/goals/calendar", "goals-calendar", "Calendar"],
      ["/inbox", "plan-inbox", "Inbox"],
      ["/goals/overview", "goals-overview", "Overview"],
    ]
    for (const [route, id, label] of hidden) {
      expect(tabIds, route).not.toContain(id)
      // Still registered: titles, the Quick Switcher and bookmarks find them,
      // and they keep the Goals workspace lit.
      expect(allNavItems, route).toContain(navItem(id))
      expect(navItem(id).soon, route).toBeFalsy()
      expect(getActiveNavItem(route), route).toMatchObject({ id, label, href: route })
      expect(getSectionForPath(route)?.id, route).toBe("plan")
    }
  })

  it("gives Memory, Insights and My Apps their pages", () => {
    // Timeline is a Progress tab since 2026-12-10.
    expect(ids(workspaceTabs.memory)).toEqual(["memory-hub"])
    expect(ids(workspaceTabs.grow)).toEqual([
      "grow-insights",
      "grow-progress",
      "growth-journal",
      "growth-habits",
      "growth-recovery",
    ])
    expect(workspaceTabs.grow!.map((i) => i.label)).toEqual([
      "This week",
      "Progress",
      "Reflect",
      "Habits",
      "Recovery",
    ])
    expect(ids(workspaceTabs.apps)).toEqual(["apps-catalog", "apps-vault"])
    expect(navItem("apps-luyra")).toMatchObject({
      href: "/finance",
      label: "Finance",
    })
  })

  it("has exactly one Finance route entry, findable as finance or money", () => {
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
  })

  it("reaches Finance through the account menu, not a primary entry", () => {
    const isFinance = (i: NavItem) => linkPath(i.href) === "/finance"
    expect(workspaceNavItems.some(isFinance)).toBe(false)
    expect(mobileNavItems.some(isFinance)).toBe(false)
    expect(toolNavItems.some(isFinance)).toBe(false)
    // One menu row, labelled by the registry item it is built from.
    const rows = secondaryNavItems.filter(isFinance)
    expect(rows.map((i) => i.id)).toEqual(["nav-finance"])
    expect(rows[0].label).toBe(navItem("apps-luyra").label)
    expect(rows[0].label).toBe("Finance")
    expect(moreNavItems.filter(isFinance).map((i) => i.id)).toEqual(["nav-finance"])
  })

  it("only uses registered routes, each inside its own workspace", () => {
    for (const [sectionId, tabs] of Object.entries(workspaceTabs)) {
      for (const tab of tabs!) {
        // A tab is a registered item — the same id and href — though it may
        // widen its own match (Tasks stays lit on Calendar and Inbox).
        const registered = allNavItems.find((item) => item.id === tab.id)
        expect(registered?.href).toBe(tab.href)
        expect(registered?.label).toBe(tab.label)
        if (!tab.href.startsWith("http")) {
          expect(getSectionForPath(linkPath(tab.href))?.id).toBe(sectionId)
        }
      }
    }
  })

  it("picks exactly one active tab even where prefixes overlap", () => {
    const plan = workspaceTabs.plan!
    expect(getActiveTab(plan, "/goals/tasks")?.id).toBe("goals-tasks")
    expect(getActiveTab(plan, "/goals")?.id).toBe("goals-goals")
    expect(getActiveTab(plan, "/goals/create")?.id).toBe("goals-goals")
    expect(getActiveTab(plan, "/goals/abc-123")?.id).toBe("goals-goals")
    // Calendar and Inbox are task views without a tab of their own, reached
    // from the Tasks page: Tasks stays lit, so the row shows where you are.
    expect(getActiveTab(plan, "/goals/calendar")?.id).toBe("goals-tasks")
    expect(getActiveTab(plan, "/inbox")?.id).toBe("goals-tasks")
    const grow = workspaceTabs.grow!
    expect(getActiveTab(grow, "/insights")?.id).toBe("grow-insights")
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
    // In every workspace, each tab is the one that wins on its own route.
    for (const [sectionId, tabs] of Object.entries(workspaceTabs)) {
      for (const tab of tabs!) {
        expect(getActiveTab(tabs!, linkPath(tab.href))?.id, `${sectionId} ${tab.href}`).toBe(tab.id)
      }
    }
  })

  it("gives Learn three tabs and always lights the one that owns the page", () => {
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

describe("mobile bottom bar + account menu", () => {
  const litTabs = (pathname: string, searchParams?: string) =>
    mobileNavItems
      .filter((item) => isNavigationItemActive({ pathname, searchParams, item }))
      .map((item) => item.id)

  it("has Home · Goals · Learn · Insights, in the sidebar's order, and no More tab", () => {
    expect(mobileNavItems.map((i) => i.id)).toEqual([
      "nav-today",
      "nav-plan",
      "nav-learn",
      "nav-grow",
    ])
    expect(mobileNavItems.map((i) => i.shortLabel ?? i.label)).toEqual([
      "Home",
      "Goals",
      "Learn",
      "Insights",
    ])
    expect(mobileNavItems.map((i) => i.href)).toEqual(["/home", "/goals", "/learn", "/insights"])
    expect(mobileNavItems).toEqual(workspaceNavItems)
    // The fifth "More" tab is gone, and so is its icon export.
    expect(Object.keys(navigationModule)).not.toContain("moreIcon")
  })

  it("lists Finance, Memory, My Apps and Ask Hengo as the secondary destinations", () => {
    expect(secondaryNavItems.map((i) => i.id)).toEqual([
      "nav-finance",
      "nav-memory",
      "nav-apps",
      "nav-ai",
    ])
    expect(secondaryNavItems.map((i) => i.label)).toEqual([
      "Finance",
      "Memory",
      "My Apps",
      "Ask Hengo",
    ])
    expect(secondaryNavItems.map((i) => linkPath(i.href))).toEqual([
      "/finance",
      "/ask-hengo/memories",
      "/apps",
      "/chat",
    ])
  })

  it("lists the secondary destinations, then Settings, in the phone's menu", () => {
    // Every workspace has a tab while Notes is off, so nothing leads the list.
    expect(moreNavItems).toEqual([...secondaryNavItems, ...toolNavItems])
    expect(moreNavItems.map((i) => i.label)).toEqual([
      "Finance",
      "Memory",
      "My Apps",
      "Ask Hengo",
      "Settings",
    ])
    expect(moreNavItems.map((i) => linkPath(i.href))).toEqual([
      "/finance",
      "/ask-hengo/memories",
      "/apps",
      "/chat",
      "/settings",
    ])
  })

  it("gives menu rows unique ids that never collide with the registry or the tabs", () => {
    const ids = moreNavItems.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    const taken = new Set([...allNavItems, ...mobileNavItems].map((i) => i.id))
    for (const item of secondaryNavItems) {
      expect(taken.has(item.id), item.id).toBe(false)
    }
  })

  it("only links the menu to registered, shipped routes", () => {
    const shipped = shippedItems(allNavItems)
    for (const item of [...secondaryNavItems, ...moreNavItems]) {
      expect(item.soon, item.id).toBeFalsy()
      expect(item.href.startsWith("http"), item.id).toBe(false)
      // The row's route is a shipped registry item's own route…
      expect(
        shipped.some((registered) => linkPath(registered.href) === linkPath(item.href)),
        item.id,
      ).toBe(true)
      // …which resolves a title, and lights the row it was opened from.
      expect(getActiveNavItem(linkPath(item.href)), item.id).toBeDefined()
      expect(isNavigationItemActive({ pathname: linkPath(item.href), item }), item.id).toBe(true)
    }
  })

  it("lights a menu row on that destination's routes only", () => {
    const litRows = (pathname: string, searchParams?: string) =>
      moreNavItems
        .filter((item) => isNavigationItemActive({ pathname, searchParams, item }))
        .map((item) => item.id)
    const cases: [string, string | undefined, string[]][] = [
      ["/finance", undefined, ["nav-finance"]],
      // Finance sits in the My Apps section, but the My Apps row stays dark there.
      ["/finance/transactions", undefined, ["nav-finance"]],
      ["/apps", undefined, ["nav-apps"]],
      ["/vault", undefined, ["nav-apps"]],
      ["/ask-hengo/memories", undefined, ["nav-memory"]],
      ["/timeline", undefined, ["nav-memory"]],
      // Timeline's page is a Progress tab, which belongs to Insights.
      ["/progress", "tab=timeline", []],
      ["/chat", undefined, ["nav-ai"]],
      ["/chat", "mode=memory", ["nav-ai"]],
      ["/settings", undefined, ["settings"]],
      ["/settings/reminders", undefined, ["settings"]],
      // Routes a bottom tab owns light no menu row.
      ["/home", undefined, []],
      ["/goals/tasks", undefined, []],
      ["/learn", undefined, []],
      ["/insights", undefined, []],
      ["/growth/habits", undefined, []],
    ]
    for (const [pathname, search, expected] of cases) {
      expect(litRows(pathname, search), `${pathname}?${search ?? ""}`).toEqual(expected)
    }
  })

  it("lights exactly one tab on tab-owned routes, which are not menu routes", () => {
    const cases: [string, string, string?][] = [
      ["/home", "nav-today"],
      // Goals owns every Planner route, tab or not.
      ["/goals", "nav-plan"],
      ["/goals/tasks", "nav-plan"],
      ["/goals/calendar", "nav-plan"],
      ["/goals/overview", "nav-plan"],
      ["/goals/create", "nav-plan"],
      ["/goals/abc-123", "nav-plan"],
      ["/inbox", "nav-plan"],
      ["/roadmap", "nav-plan"],
      ["/learn", "nav-learn"],
      ["/vocab", "nav-learn"],
      ["/korean-coach", "nav-learn"],
      ["/history", "nav-learn"],
      // Insights owns the old Growth routes.
      ["/insights", "nav-grow"],
      ["/progress", "nav-grow"],
      ["/progress", "nav-grow", "tab=timeline"],
      ["/growth", "nav-grow"],
      ["/growth/habits", "nav-grow"],
      ["/growth/habits/abc-123", "nav-grow"],
      ["/growth/journal", "nav-grow"],
      ["/growth/recovery", "nav-grow"],
      ["/growth/recovery/insights", "nav-grow"],
    ]
    for (const [route, id, search] of cases) {
      expect(litTabs(route, search), `${route}?${search ?? ""}`).toEqual([id])
      expect(isMoreRoute(route, search), `${route}?${search ?? ""}`).toBe(false)
    }
  })

  it("lights no tab on routes no tab owns, and counts them as menu routes", () => {
    const cases: [string, string?][] = [
      ["/finance"],
      ["/finance/transactions"],
      ["/vault"],
      ["/apps"],
      ["/chat"],
      ["/chat", "mode=memory"],
      ["/settings"],
      ["/settings/security"],
      ["/ask-hengo/memories"],
      ["/timeline"],
    ]
    for (const [route, search] of cases) {
      expect(litTabs(route, search), `${route}?${search ?? ""}`).toEqual([])
      expect(isMoreRoute(route, search), `${route}?${search ?? ""}`).toBe(true)
    }
  })

  it("gives every workspace a phone entry: a tab or a menu row", () => {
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

  it("has no sidebar, rail or tab entry for the assistant, and one account-menu row", () => {
    for (const item of [...workspaceNavItems, ...toolNavItems, ...mobileNavItems]) {
      expect(linkPath(item.href)).not.toBe("/chat")
    }
    expect(secondaryNavItems.filter((i) => linkPath(i.href) === "/chat")).toHaveLength(1)
    expect(moreNavItems.filter((i) => linkPath(i.href) === "/chat")).toHaveLength(1)
    // The row is AI-only, which is what lets the menus drop it while AI is off.
    expect(isAiOnlyHref(moreNavItems.find((i) => i.id === "nav-ai")!.href)).toBe(true)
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

  it("opens Insights on This week and keeps the old Growth ids pointing at their homes", () => {
    const grow = navSections.find((s) => s.id === "grow")!
    expect(grow).toMatchObject({ label: "Insights", href: "/insights" })
    // The new page leads the section, so it wins the title on /insights.
    expect(grow.items[0]).toMatchObject({
      id: "grow-insights",
      href: "/insights",
      label: "This week",
    })
    expect(getActiveNavItem("/insights")?.id).toBe("grow-insights")
    // Recovery's own Insights screen is a different page and stays Recovery's.
    expect(getActiveNavItem("/growth/recovery/insights")?.id).toBe("growth-recovery")
    expect(active("/growth/recovery/insights", "grow-insights")).toBe(false)
    // /growth is a redirect stub to Habits; its item stays registered for old links.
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

  it("files Korean correction History under Learn, with its page in Progress", () => {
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

  it("keeps every Korean route inside Learn, with specific titles", () => {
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

  it("resolves the Goals workspace's titles, and keeps Inbox in it", () => {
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
      "/goals/calendar",
      "/inbox",
      "/roadmap",
      "/insights",
      "/growth/recovery",
      "/finance",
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
    expect(workspaceNavItems[0].href).toBe("/home")
    expect(navSections.find((s) => s.id === "today")!.items).toContain(todayItem)
  })

  it("resolves a section and a title for /home like any other route", () => {
    expect(getSectionForPath("/home")?.label).toBe("Home")
    expect(getActiveNavItem("/home")?.label).toBe("Home")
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

  it("restores the Notes workspace as a fifth sidebar entry, with its tabs", async () => {
    const nav = await loadWithNotes()
    const memory = nav.navSections.find((s) => s.id === "memory")!
    expect(memory).toMatchObject({ label: "Notes", href: "/notes" })
    expect(memory.items.map((i) => i.id)).toEqual(["memory-notes", "memory-hub", "review-timeline"])
    expect(nav.workspaceTabs.memory?.map((i) => i.id)).toEqual(["memory-notes", "memory-hub"])
    expect(nav.workspaceNavItems.map((i) => i.id)).toEqual([
      "nav-today",
      "nav-plan",
      "nav-learn",
      "nav-grow",
      "nav-memory",
    ])
    expect(nav.workspaceNavItems.map((i) => i.label)).toEqual([
      "Home",
      "Goals",
      "Learn",
      "Insights",
      "Notes",
    ])
    expect(nav.workspaceNavItems.at(-1)!.href).toBe("/notes")
  })

  it("keeps the four mobile tabs and moves the workspace into the phone's menu", async () => {
    const nav = await loadWithNotes()
    expect(nav.mobileNavItems.map((i) => i.id)).toEqual([
      "nav-today",
      "nav-plan",
      "nav-learn",
      "nav-grow",
    ])
    expect(nav.mobileNavItems.map((i) => i.shortLabel ?? i.label)).toEqual([
      "Home",
      "Goals",
      "Learn",
      "Insights",
    ])
    // It is a workspace now, so it leaves the secondary destinations…
    expect(nav.secondaryNavItems.map((i) => i.id)).toEqual(["nav-finance", "nav-apps", "nav-ai"])
    // …and the menu lists it once, first, as the workspace without a tab.
    expect(nav.moreNavItems.map((i) => i.id)).toEqual([
      "nav-memory",
      "nav-finance",
      "nav-apps",
      "nav-ai",
      "settings",
    ])
    expect(nav.moreNavItems.map((i) => i.label)).toEqual([
      "Notes",
      "Finance",
      "My Apps",
      "Ask Hengo",
      "Settings",
    ])
    expect(nav.moreNavItems[0]).toBe(nav.workspaceNavItems.at(-1))
  })

  it("makes /notes routes findable and lit again", async () => {
    const nav = await loadWithNotes()
    expect(nav.allNavItems.map((i) => i.href)).toContain("/notes")
    expect(nav.getSectionForPath("/notes")?.id).toBe("memory")
    const lit = (items: NavItem[], pathname: string) =>
      items.filter((item) => nav.isNavigationItemActive({ pathname, item })).map((item) => item.id)
    for (const route of ["/notes", "/notes/projects/abc-123", "/timeline", "/ask-hengo/memories"]) {
      // The sidebar workspace and the phone's menu row light; no tab does.
      expect(lit(nav.workspaceNavItems, route), route).toEqual(["nav-memory"])
      expect(lit(nav.moreNavItems, route), route).toEqual(["nav-memory"])
      expect(lit(nav.mobileNavItems, route), route).toEqual([])
      expect(nav.isMoreRoute(route), route).toBe(true)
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
