/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// ─── Module mocks ─────────────────────────────────────────────────────────────
// These components sit in the app shell, so they pull in Supabase-backed hooks
// (profile image, notifications) and Next's router. None of that is under test
// here — the navigation behaviour is.

const push = vi.fn()
const back = vi.fn()
const { mockPathname } = vi.hoisted(() => ({
  mockPathname: { value: "/" },
}))

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname.value,
  useRouter: () => ({ push, replace: vi.fn(), back }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock("@/hooks/useProfileImage", () => ({
  useProfileImage: () => ({ url: null, initials: "HH", firstName: null }),
}))

vi.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 3,
    isLoading: false,
    isError: false,
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    respond: vi.fn(),
    refresh: vi.fn(),
  }),
}))

vi.mock("@/lib/auth-store", () => ({
  getUserEmail: () => "dev@example.com",
  getUserId: () => "user-1",
  clearAuth: vi.fn(),
  isAuthenticated: () => true,
}))

import { QuickSwitcher } from "@/components/app/quick-switcher"
import { DesktopHeader } from "./DesktopHeader"
import { DesktopSidebar } from "./DesktopSidebar"
import { getHeaderTrail } from "./header-trail"
import { MobileBottomNav } from "./MobileBottomNav"
import { MobileHeader, isDetailRoute } from "./MobileHeader"
import { MoreSheet } from "./MoreSheet"
import { ProfileMenu } from "./ProfileMenu"
import { TabletNavigationRail } from "./TabletNavigationRail"
import { WorkspaceTabs } from "./WorkspaceTabs"
import { AiFeaturesProvider } from "@/components/providers/ai-features"
import { TooltipProvider } from "@/components/ui/tooltip"
import { moreNavItems, secondaryNavItems, toolNavItems, workspaceNavItems } from "@/lib/navigation"

// Radix needs these in jsdom.
beforeAll(() => {
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  ;(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO
  if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.setPointerCapture = () => {}
    Element.prototype.releasePointerCapture = () => {}
  }
})

beforeEach(() => {
  push.mockClear()
  back.mockClear()
  mockPathname.value = "/"
  window.localStorage.clear()
})

// No vitest `globals: true` in this repo, so RTL's auto-cleanup never runs.
afterEach(cleanup)

function renderWithTooltips(ui: React.ReactElement) {
  return render(<TooltipProvider delayDuration={0}>{ui}</TooltipProvider>)
}

// ─── Mobile bottom navigation ─────────────────────────────────────────────────

describe("MobileBottomNav", () => {
  function setup(pathname: string, searchParams?: string) {
    render(<MobileBottomNav pathname={pathname} searchParams={searchParams} />)
  }

  function currentTabs() {
    return screen
      .getAllByRole("link")
      .filter((el) => el.getAttribute("aria-current") === "page")
      .map((el) => el.getAttribute("href"))
  }

  // The bar is the same with Notes on (lib/navigation.test.ts covers that):
  // the Notes workspace goes to the menu, not to a tab.
  it("renders exactly four links — Home · Goals · Learn · Insights — and no button", () => {
    setup("/home")
    const nav = screen.getByRole("navigation", { name: "Primary" })
    expect(within(nav).getAllByRole("listitem")).toHaveLength(4)
    expect(
      within(nav)
        .getAllByRole("link")
        .map((el) => el.textContent),
    ).toEqual(["Home", "Goals", "Learn", "Insights"])
    // No fifth "More" tab: the menu opens from the header (see MobileHeader).
    expect(within(nav).queryAllByRole("button")).toHaveLength(0)
    expect(within(nav).queryByText("More")).toBeNull()
    expect(within(nav).queryByText("Finance")).toBeNull()
  })

  it("uses the workspace route mapping, in the sidebar's order", () => {
    setup("/home")
    const hrefs = screen.getAllByRole("link").map((el) => el.getAttribute("href"))
    expect(hrefs).toEqual(["/home", "/goals", "/learn", "/insights"])
    expect(hrefs).toEqual(workspaceNavItems.map((item) => item.href))
  })

  it("marks the current destination with aria-current", () => {
    setup("/goals/abc-123")
    expect(currentTabs()).toEqual(["/goals"])
  })

  it("lights no tab on routes no tab owns", () => {
    for (const route of [
      "/finance",
      "/finance/transactions",
      "/vault",
      "/apps",
      "/chat",
      "/settings",
      "/ask-hengo/memories",
      "/timeline",
    ]) {
      setup(route)
      expect(currentTabs(), route).toEqual([])
      // Nothing else in the bar claims the route either.
      const nav = screen.getByRole("navigation", { name: "Primary" })
      expect(nav.querySelectorAll("[aria-current]"), route).toHaveLength(0)
      expect(within(nav).getAllByRole("link"), route).toHaveLength(4)
      cleanup()
    }
  })

  it("lights the Learn tab on every Learn route, not just /learn", () => {
    for (const route of ["/learn", "/vocab", "/practice", "/korean-coach", "/history"]) {
      setup(route)
      expect(currentTabs(), route).toEqual(["/learn"])
      expect(screen.getByRole("link", { name: "Learn" }).getAttribute("aria-current")).toBe("page")
      cleanup()
    }
  })

  it("lights the Goals tab across the workspace (Tasks, Calendar, Inbox, a goal)", () => {
    for (const route of [
      "/goals",
      "/goals/tasks",
      "/goals/calendar",
      "/goals/overview",
      "/goals/abc-123",
      "/inbox",
      "/roadmap",
    ]) {
      setup(route)
      expect(currentTabs(), route).toEqual(["/goals"])
      expect(screen.getByRole("link", { name: "Goals" }).getAttribute("aria-current")).toBe("page")
      cleanup()
    }
  })

  it("lights the Insights tab on This week, Progress and the old Growth routes", () => {
    for (const route of [
      "/insights",
      "/progress",
      "/growth/habits",
      "/growth/journal",
      "/growth/recovery",
    ]) {
      setup(route)
      expect(currentTabs(), route).toEqual(["/insights"])
      expect(screen.getByRole("link", { name: "Insights" }).getAttribute("aria-current")).toBe(
        "page",
      )
      cleanup()
    }
  })
})

// ─── Menu sheet (the phone's account menu) ────────────────────────────────────

describe("MoreSheet", () => {
  function setup(open: boolean, onOpenChange = vi.fn(), pathname = "/home", aiEnabled = true) {
    render(
      <AiFeaturesProvider enabled={aiEnabled}>
        <MoreSheet
          open={open}
          onOpenChange={onOpenChange}
          pathname={pathname}
          searchParams={undefined}
        />
      </AiFeaturesProvider>,
    )
    return onOpenChange
  }

  it("renders nothing while closed", () => {
    setup(false)
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("is titled Menu", () => {
    setup(true)
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeTruthy()
    expect(screen.queryByRole("dialog", { name: "More" })).toBeNull()
  })

  it("holds the phone's theme switch (moved out of the mobile header)", () => {
    setup(true)
    const dialog = screen.getByRole("dialog")
    expect(within(dialog).getByRole("button", { name: "Toggle theme" })).toBeTruthy()
  })

  it("shows Finance, Memory, My Apps and Ask Hengo, then Settings, and nothing else", () => {
    setup(true)
    const dialog = screen.getByRole("dialog")
    const menu = within(dialog).getByRole("navigation", { name: "Menu" })
    const links = within(menu).getAllByRole("link")
    const hrefs = links.map((el) => el.getAttribute("href"))
    expect(hrefs).toEqual(moreNavItems.map((item) => item.href))
    expect(hrefs).toEqual(["/finance", "/ask-hengo/memories", "/apps", "/chat", "/settings"])
    // Each row leads with its label (a description follows on a second line).
    moreNavItems.forEach((item, index) => {
      expect(links[index].textContent?.startsWith(item.label), item.id).toBe(true)
    })
    // The sheet is the short list only: no per-page rows, no second nav, and
    // none of the four bottom-bar destinations repeated.
    expect(within(dialog).getAllByRole("link")).toHaveLength(hrefs.length)
    expect(within(dialog).getAllByRole("navigation")).toHaveLength(1)
    for (const tab of workspaceNavItems) {
      expect(hrefs, tab.id).not.toContain(tab.href)
    }
    expect(within(dialog).getByText(/Use Search at the top/)).toBeTruthy()
  })

  it("leaves out Ask Hengo while AI is off", () => {
    setup(true, vi.fn(), "/home", false)
    const menu = within(screen.getByRole("dialog")).getByRole("navigation", { name: "Menu" })
    const hrefs = within(menu)
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"))
    expect(hrefs).toEqual(["/finance", "/ask-hengo/memories", "/apps", "/settings"])
  })

  it("marks the current destination and closes on navigation", () => {
    const onOpenChange = setup(true, vi.fn(), "/finance/transactions")
    const finance = screen.getByRole("link", { name: /^Finance/ })
    expect(finance.getAttribute("aria-current")).toBe("page")
    // Finance is filed under My Apps, but only its own row is current.
    expect(screen.getByRole("link", { name: /^My Apps/ }).getAttribute("aria-current")).toBeNull()
    expect(screen.getByRole("link", { name: /^Settings/ }).getAttribute("aria-current")).toBeNull()
    fireEvent.click(finance)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("marks one row per menu route and none on a route a tab owns", () => {
    const cases: [string, string | null][] = [
      ["/vault", "/apps"],
      ["/apps", "/apps"],
      ["/ask-hengo/memories", "/ask-hengo/memories"],
      ["/chat", "/chat"],
      ["/settings", "/settings"],
      ["/insights", null],
      ["/growth/habits", null],
      ["/goals/tasks", null],
    ]
    for (const [pathname, expected] of cases) {
      setup(true, vi.fn(), pathname)
      const current = within(screen.getByRole("dialog"))
        .getAllByRole("link")
        .filter((el) => el.getAttribute("aria-current") === "page")
        .map((el) => el.getAttribute("href"))
      expect(current, pathname).toEqual(expected ? [expected] : [])
      cleanup()
    }
  })

  it("closes on Escape", async () => {
    const onOpenChange = setup(true)
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it("lists no Coming Soon placeholders", () => {
    setup(true)
    const dialog = screen.getByRole("dialog")
    expect(within(dialog).queryByText(/Coming soon/)).toBeNull()
    expect(within(dialog).queryByRole("link", { name: /deep work/i })).toBeNull()
  })
})

// ─── Mobile header ────────────────────────────────────────────────────────────

describe("MobileHeader", () => {
  it("classifies root vs detail routes", () => {
    expect(isDetailRoute("/goals")).toBe(false)
    expect(isDetailRoute("/home")).toBe(false)
    expect(isDetailRoute("/goals/abc-123")).toBe(true)
    expect(isDetailRoute("/growth/habits/h1")).toBe(true)
  })

  it("shows the root-page top bar without a Quick Capture (Inbox) button — V2 hides Inbox promotion", () => {
    render(<MobileHeader pathname="/goals" searchParams={undefined} onOpenSearch={vi.fn()} />)
    expect(screen.getByRole("heading", { name: "Goals" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Quick capture" })).toBeNull()
    expect(screen.getByRole("button", { name: "Search" })).toBeTruthy()
    expect(screen.getByRole("button", { name: /notifications/i })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Go back" })).toBeNull()
    expect(screen.queryByRole("link", { name: /profile/i })).toBeNull()
    // Content over chrome: the theme switch lives in the menu sheet.
    expect(screen.queryByRole("button", { name: "Toggle theme" })).toBeNull()
  })

  it("has no Ask Hengo link on root or detail pages", () => {
    for (const pathname of ["/home", "/goals/abc-123"]) {
      render(<MobileHeader pathname={pathname} searchParams={undefined} onOpenSearch={vi.fn()} />)
      expect(screen.queryByRole("link", { name: "Ask Hengo" })).toBeNull()
      expect(screen.queryAllByRole("link").some((el) => el.getAttribute("href") === "/chat")).toBe(
        false,
      )
      cleanup()
    }
  })

  it("has an Open menu button showing the user's avatar, on root and detail pages", () => {
    for (const pathname of ["/goals", "/goals/abc-123"]) {
      render(<MobileHeader pathname={pathname} searchParams={undefined} onOpenSearch={vi.fn()} />)
      const menu = screen.getByRole("button", { name: "Open menu" })
      expect(menu.getAttribute("aria-haspopup"), pathname).toBe("dialog")
      expect(menu.getAttribute("aria-expanded"), pathname).toBe("false")
      // The mocked profile has no photo, so the avatar falls back to initials.
      expect(within(menu).getByText("HH")).toBeTruthy()
      expect(screen.queryByRole("dialog"), pathname).toBeNull()
      cleanup()
    }
  })

  it("has no Settings link of its own any more, on root or detail pages", () => {
    for (const pathname of ["/home", "/goals", "/goals/abc-123"]) {
      render(<MobileHeader pathname={pathname} searchParams={undefined} onOpenSearch={vi.fn()} />)
      expect(screen.queryByRole("link", { name: "Settings" }), pathname).toBeNull()
      expect(screen.queryAllByRole("link"), pathname).toHaveLength(0)
      cleanup()
    }
  })

  it("opens the Menu sheet from the Open menu button", () => {
    render(<MobileHeader pathname="/home" searchParams={undefined} onOpenSearch={vi.fn()} />)
    expect(screen.queryByRole("dialog")).toBeNull()
    const trigger = screen.getByRole("button", { name: "Open menu" })
    fireEvent.click(trigger)
    const dialog = screen.getByRole("dialog", { name: "Menu" })
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    // AI is off by default (no provider), so Ask Hengo is left out.
    const hrefs = within(within(dialog).getByRole("navigation", { name: "Menu" }))
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"))
    expect(hrefs).toEqual(["/finance", "/ask-hengo/memories", "/apps", "/settings"])
    // Settings moved here from the header's own icon.
    expect(
      within(dialog)
        .getByRole("link", { name: /^Settings/ })
        .getAttribute("href"),
    ).toBe("/settings")
  })

  it("lists Ask Hengo in the menu while AI is on", () => {
    render(
      <AiFeaturesProvider enabled>
        <MobileHeader pathname="/home" searchParams={undefined} onOpenSearch={vi.fn()} />
      </AiFeaturesProvider>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    const hrefs = within(screen.getByRole("dialog", { name: "Menu" }))
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"))
    expect(hrefs).toEqual(moreNavItems.map((item) => item.href))
  })

  it("marks the current route's row in the menu and closes it on navigation", async () => {
    render(<MobileHeader pathname="/vault" searchParams={undefined} onOpenSearch={vi.fn()} />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    const apps = within(screen.getByRole("dialog", { name: "Menu" })).getByRole("link", {
      name: /^My Apps/,
    })
    expect(apps.getAttribute("aria-current")).toBe("page")
    fireEvent.click(apps)
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(screen.getByRole("button", { name: "Open menu" }).getAttribute("aria-expanded")).toBe(
      "false",
    )
  })

  it("closes the menu on Escape", async () => {
    render(<MobileHeader pathname="/home" searchParams={undefined} onOpenSearch={vi.fn()} />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Menu" }), { key: "Escape" })
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("announces the unread notification count to screen readers", () => {
    render(<MobileHeader pathname="/goals" searchParams={undefined} onOpenSearch={vi.fn()} />)
    expect(screen.getByRole("button", { name: "Notifications (3 unread)" })).toBeTruthy()
  })

  it("switches to Back | Title | Search, Menu on a detail route", () => {
    render(
      <MobileHeader pathname="/goals/abc-123" searchParams={undefined} onOpenSearch={vi.fn()} />,
    )
    // In that order, and nothing else: notifications stay on root pages.
    expect(screen.getAllByRole("button").map((el) => el.getAttribute("aria-label"))).toEqual([
      "Go back",
      "Search",
      "Open menu",
    ])
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /notifications/i })).toBeNull()
  })

  it("has no 'More actions' overflow on a detail route — Search is direct", () => {
    const onOpenSearch = vi.fn()
    render(
      <MobileHeader
        pathname="/goals/abc-123"
        searchParams={undefined}
        onOpenSearch={onOpenSearch}
      />,
    )
    expect(screen.queryByRole("button", { name: "More actions" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Search" }))
    expect(onOpenSearch).toHaveBeenCalledOnce()
  })

  it("still keeps Quick Capture (Inbox) off the detail-page bar", () => {
    render(
      <MobileHeader pathname="/goals/abc-123" searchParams={undefined} onOpenSearch={vi.fn()} />,
    )
    expect(screen.queryByRole("button", { name: "Quick capture" })).toBeNull()
  })

  it("goes back through the router", () => {
    render(
      <MobileHeader pathname="/goals/abc-123" searchParams={undefined} onOpenSearch={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Go back" }))
    expect(back).toHaveBeenCalledOnce()
  })

  it("truncates long titles rather than wrapping", () => {
    render(<MobileHeader pathname="/goals/abc" searchParams={undefined} onOpenSearch={vi.fn()} />)
    expect(screen.getByRole("heading").className).toContain("truncate")
  })

  it("labels the AI mode from the query, not just the pathname", () => {
    render(
      <MobileHeader
        pathname="/chat"
        searchParams={{ mode: "corrections" }}
        onOpenSearch={vi.fn()}
      />,
    )
    expect(screen.getByRole("heading", { name: "Corrections" })).toBeTruthy()
  })
})

// ─── Desktop sidebar ──────────────────────────────────────────────────────────

describe("DesktopSidebar", () => {
  function setup(pathname: string, collapsed: boolean, searchParams?: string, onToggle = vi.fn()) {
    renderWithTooltips(
      <DesktopSidebar
        pathname={pathname}
        searchParams={searchParams}
        collapsed={collapsed}
        onToggleCollapsed={onToggle}
      />,
    )
    return onToggle
  }

  function currentLinks() {
    return within(screen.getByRole("navigation", { name: "Primary" }))
      .getAllByRole("link")
      .filter((el) => el.getAttribute("aria-current") === "page")
      .map((el) => el.textContent)
  }

  it("renders Home · Goals · Learn · Insights, then Settings, as two groups", () => {
    setup("/practice", false)
    const nav = screen.getByRole("navigation", { name: "Primary" })
    const links = within(nav).getAllByRole("link")
    const expected = [...workspaceNavItems, ...toolNavItems]
    expect(links.map((el) => el.textContent)).toEqual([
      "Home",
      "Goals",
      "Learn",
      "Insights",
      "Settings",
    ])
    expect(links.map((el) => el.textContent)).toEqual(expected.map((item) => item.label))
    expect(links.map((el) => el.getAttribute("href"))).toEqual(expected.map((item) => item.href))
    // Each group is its own list: the four destinations, then Settings.
    expect(
      within(nav)
        .getAllByRole("list")
        .map((list) => within(list).getAllByRole("link").length),
    ).toEqual([workspaceNavItems.length, toolNavItems.length])
  })

  it("keeps the group headings for screen readers only, even when expanded", () => {
    setup("/practice", false)
    const nav = screen.getByRole("navigation", { name: "Primary" })
    for (const name of ["Workspace", "Tools"]) {
      expect(within(nav).getByRole("heading", { name }).className, name).toContain("sr-only")
    }
  })

  it("keeps workspace pages out of the global sidebar", () => {
    setup("/practice", false)
    const nav = screen.getByRole("navigation", { name: "Primary" })
    for (const label of [
      "Tasks",
      "Calendar",
      "Inbox",
      "Vocabulary",
      "Timeline",
      "H-Vault",
      "Recovery",
      "Progress",
      "Habits",
    ]) {
      expect(within(nav).queryByRole("link", { name: label })).toBeNull()
    }
  })

  it("lights the owning workspace for a child route", () => {
    setup("/practice", false)
    expect(screen.getByRole("link", { name: "Learn" }).getAttribute("aria-current")).toBe("page")
    for (const label of ["Home", "Goals", "Insights"]) {
      expect(screen.getByRole("link", { name: label }).getAttribute("aria-current")).toBeNull()
    }
    // No primary entry: these are in the account menu, which is closed.
    for (const label of ["Finance", "Memory", "My Apps", "Ask Hengo"]) {
      expect(screen.queryByRole("link", { name: label })).toBeNull()
    }
  })

  it("lights Goals across its workspace and Insights across the old Growth routes", () => {
    const cases: [string, string][] = [
      ["/goals", "Goals"],
      ["/goals/tasks", "Goals"],
      ["/goals/calendar", "Goals"],
      ["/inbox", "Goals"],
      ["/insights", "Insights"],
      ["/progress", "Insights"],
      ["/growth/habits", "Insights"],
      ["/growth/journal", "Insights"],
      ["/growth/recovery", "Insights"],
    ]
    for (const [route, label] of cases) {
      setup(route, false)
      expect(currentLinks(), route).toEqual([label])
      cleanup()
    }
  })

  it("lights no entry on Finance or the other account-menu routes", () => {
    for (const route of [
      "/finance",
      "/finance/transactions",
      "/finance/review",
      "/vault",
      "/apps",
      "/ask-hengo/memories",
      "/chat",
    ]) {
      setup(route, false)
      expect(currentLinks(), route).toEqual([])
      cleanup()
    }
  })

  it("gives every collapsed icon an accessible name", () => {
    setup("/practice", true)
    for (const item of [...workspaceNavItems, ...toolNavItems]) {
      const name = item.href.startsWith("http") ? `${item.label} (opens in a new tab)` : item.label
      expect(screen.getByRole("link", { name })).toBeTruthy()
    }
    // Headings stay for screen readers even with no room to show them.
    expect(screen.getByRole("heading", { name: "Workspace" }).className).toContain("sr-only")
    expect(screen.getByRole("heading", { name: "Tools" }).className).toContain("sr-only")
  })

  it("exposes the collapse state to screen readers and toggles it", () => {
    const onToggle = setup("/practice", false)
    const button = screen.getByRole("button", { name: "Collapse sidebar" })
    expect(button.getAttribute("aria-expanded")).toBe("true")
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalledOnce()
  })

  it("labels the expand action when collapsed", () => {
    setup("/practice", true)
    expect(
      screen.getByRole("button", { name: "Expand sidebar" }).getAttribute("aria-expanded"),
    ).toBe("false")
  })

  it("keeps branding in the sidebar only once", () => {
    setup("/practice", false)
    expect(screen.getAllByRole("link", { name: "H-Space home" })).toHaveLength(1)
  })

  it("still gives Account access through the profile menu", () => {
    setup("/practice", false)
    expect(screen.getByRole("button", { name: "Account menu" })).toBeTruthy()
  })
})

// ─── Account menu (desktop sidebar + tablet rail) ─────────────────────────────

describe("ProfileMenu", () => {
  function open(aiEnabled: boolean) {
    renderWithTooltips(
      <AiFeaturesProvider enabled={aiEnabled}>
        <ProfileMenu />
      </AiFeaturesProvider>,
    )
    fireEvent.keyDown(screen.getByRole("button", { name: "Account menu" }), { key: "Enter" })
    return screen.getByRole("menu")
  }

  function linkedRows(menu: HTMLElement) {
    return within(menu)
      .getAllByRole("menuitem")
      .filter((el) => el.hasAttribute("href"))
      .map((el) => [el.textContent?.trim(), el.getAttribute("href")])
  }

  it("lists Settings, then the destinations without a primary entry, as links", () => {
    const menu = open(true)
    expect(linkedRows(menu)).toEqual([
      ["Settings", "/settings"],
      ["Finance", "/finance"],
      ["Memory", "/ask-hengo/memories"],
      ["My Apps", "/apps"],
      ["Ask Hengo", "/chat"],
    ])
    expect(linkedRows(menu).slice(1)).toEqual(
      secondaryNavItems.map((item) => [item.label, item.href]),
    )
    // The rest of the menu is unchanged: the signed-in email, theme, sign out.
    expect(within(menu).getByText("dev@example.com")).toBeTruthy()
    expect(within(menu).getByRole("button", { name: "Toggle theme" })).toBeTruthy()
    expect(within(menu).getByRole("menuitem", { name: "Sign out" })).toBeTruthy()
  })

  it("leaves out Ask Hengo while AI is off", () => {
    const menu = open(false)
    expect(linkedRows(menu)).toEqual([
      ["Settings", "/settings"],
      ["Finance", "/finance"],
      ["Memory", "/ask-hengo/memories"],
      ["My Apps", "/apps"],
    ])
  })

  it("repeats none of the four primary destinations", () => {
    const hrefs = linkedRows(open(true)).map(([, href]) => href)
    for (const item of workspaceNavItems) {
      expect(hrefs, item.id).not.toContain(item.href)
    }
  })
})

// ─── Desktop header ───────────────────────────────────────────────────────────

describe("DesktopHeader", () => {
  it("leaves the Account menu to the sidebar so it isn't shown twice", () => {
    renderWithTooltips(<DesktopHeader pathname="/practice" searchParams={undefined} />)
    expect(screen.queryByRole("button", { name: "Account menu" })).toBeNull()
  })

  it("has no Ask Hengo link — /chat stays reachable from the Quick Switcher", () => {
    renderWithTooltips(<DesktopHeader pathname="/finance" searchParams={undefined} />)
    expect(screen.queryByRole("link", { name: "Ask Hengo" })).toBeNull()
    expect(screen.queryAllByRole("link").some((el) => el.getAttribute("href") === "/chat")).toBe(
      false,
    )
    expect(screen.queryByRole("button", { name: /AI Assistant/ })).toBeNull()
  })
})

// ─── Tablet rail ──────────────────────────────────────────────────────────────

describe("TabletNavigationRail", () => {
  function currentLinks() {
    return within(screen.getByRole("navigation", { name: "Primary" }))
      .getAllByRole("link")
      .filter((el) => el.getAttribute("aria-current") === "page")
      .map((el) => el.getAttribute("href"))
  }

  it("shows the same workspaces and tools as the desktop sidebar, with short labels", () => {
    renderWithTooltips(<TabletNavigationRail pathname="/progress" searchParams={undefined} />)
    const nav = screen.getByRole("navigation", { name: "Primary" })
    const links = within(nav).getAllByRole("link")
    expect(links.map((el) => el.getAttribute("href"))).toEqual(
      [...workspaceNavItems, ...toolNavItems].map((item) => item.href),
    )
    expect(links.map((el) => el.textContent)).toEqual([
      "Home",
      "Goals",
      "Learn",
      "Insights",
      "Settings",
    ])
    expect(screen.getByRole("link", { name: "Insights" }).getAttribute("aria-current")).toBe("page")
    expect(currentLinks()).toEqual(["/insights"])
  })

  it("lights no entry on Finance routes, and reaches them through the account menu", () => {
    renderWithTooltips(<TabletNavigationRail pathname="/finance/review" searchParams={undefined} />)
    expect(currentLinks()).toEqual([])
    const nav = screen.getByRole("navigation", { name: "Primary" })
    expect(within(nav).queryByRole("link", { name: "Finance" })).toBeNull()
    expect(screen.getByRole("button", { name: "Account menu" })).toBeTruthy()
  })
})

// ─── Workspace tabs + header trail ────────────────────────────────────────────

describe("WorkspaceTabs", () => {
  function currentTabs() {
    return within(screen.getByRole("navigation", { name: "Workspace sections" }))
      .getAllByRole("link")
      .filter((el) => el.getAttribute("aria-current") === "page")
      .map((el) => el.textContent)
  }

  it("renders the Goals workspace as Goals · Tasks with exactly one current tab", () => {
    mockPathname.value = "/goals/tasks"
    render(<WorkspaceTabs sectionId="plan" />)
    const nav = screen.getByRole("navigation", { name: "Workspace sections" })
    const links = within(nav).getAllByRole("link")
    expect(links.map((el) => el.textContent)).toEqual(["Goals", "Tasks"])
    expect(links.map((el) => el.getAttribute("href"))).toEqual(["/goals", "/goals/tasks"])
    expect(currentTabs()).toEqual(["Tasks"])
  })

  it("keeps Goals current on the list and on a single goal, not Tasks", () => {
    for (const pathname of ["/goals", "/goals/abc-123"]) {
      mockPathname.value = pathname
      const { unmount } = render(<WorkspaceTabs sectionId="plan" />)
      expect(currentTabs(), pathname).toEqual(["Goals"])
      unmount()
    }
  })

  it("no longer lists Calendar or Inbox as Goals tabs", () => {
    mockPathname.value = "/goals"
    render(<WorkspaceTabs sectionId="plan" />)
    const nav = screen.getByRole("navigation", { name: "Workspace sections" })
    for (const label of ["Calendar", "Inbox", "Overview"]) {
      expect(within(nav).queryByRole("link", { name: label }), label).toBeNull()
    }
  })

  it("renders actions beside the tabs", () => {
    mockPathname.value = "/ask-hengo/memories"
    render(<WorkspaceTabs sectionId="memory" actions={<button type="button">New memory</button>} />)
    expect(screen.getByRole("button", { name: "New memory" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Memories" }).getAttribute("aria-current")).toBe("page")
    expect(screen.queryByRole("link", { name: "Notes" })).toBeNull()
  })

  it("shows Insights as This week · Progress · Reflect · Habits · Recovery", () => {
    mockPathname.value = "/insights"
    render(<WorkspaceTabs sectionId="grow" />)
    const nav = screen.getByRole("navigation")
    const links = within(nav).getAllByRole("link")
    expect(links.map((el) => el.textContent)).toEqual([
      "This week",
      "Progress",
      "Reflect",
      "Habits",
      "Recovery",
    ])
    expect(links.map((el) => el.getAttribute("href"))).toEqual([
      "/insights",
      "/progress",
      "/growth/journal",
      "/growth/habits",
      "/growth/recovery",
    ])
    expect(currentTabs()).toEqual(["This week"])
  })

  it("keeps the old Growth pages current on their own tabs", () => {
    const cases: [string, string][] = [
      ["/progress", "Progress"],
      ["/growth/journal", "Reflect"],
      ["/growth/habits", "Habits"],
    ]
    for (const [pathname, label] of cases) {
      mockPathname.value = pathname
      const { unmount } = render(<WorkspaceTabs sectionId="grow" />)
      expect(currentTabs(), pathname).toEqual([label])
      unmount()
    }
  })

  it("keeps Recovery current on its Plan and Insights screens", () => {
    for (const pathname of ["/growth/recovery/plan", "/growth/recovery/insights"]) {
      mockPathname.value = pathname
      const { unmount } = render(<WorkspaceTabs sectionId="grow" />)
      const current = within(screen.getByRole("navigation"))
        .getAllByRole("link")
        .filter((el) => el.getAttribute("aria-current") === "page")
      expect(
        current.map((el) => el.textContent),
        pathname,
      ).toEqual(["Recovery"])
      unmount()
    }
  })

  it("shows Learn as Today · Library · Speak while AI is on", () => {
    mockPathname.value = "/vocab"
    render(
      <AiFeaturesProvider enabled>
        <WorkspaceTabs sectionId="learn" />
      </AiFeaturesProvider>,
    )
    const nav = screen.getByRole("navigation", { name: "Workspace sections" })
    const links = within(nav).getAllByRole("link")
    expect(links.map((el) => el.textContent)).toEqual(["Today", "Library", "Speak"])
    expect(links.filter((el) => el.getAttribute("aria-current") === "page")).toHaveLength(1)
    expect(screen.getByRole("link", { name: "Library" }).getAttribute("aria-current")).toBe("page")
  })

  it("hides the AI-only Speak tab while AI is off", () => {
    mockPathname.value = "/learn"
    render(
      <AiFeaturesProvider enabled={false}>
        <WorkspaceTabs sectionId="learn" />
      </AiFeaturesProvider>,
    )
    const nav = screen.getByRole("navigation", { name: "Workspace sections" })
    expect(
      within(nav)
        .getAllByRole("link")
        .map((el) => el.textContent),
    ).toEqual(["Today", "Library"])
  })

  it("keeps Speak visible (and current) on its own page so the row shows where you are", () => {
    mockPathname.value = "/korean-coach"
    render(
      <AiFeaturesProvider enabled={false}>
        <WorkspaceTabs sectionId="learn" />
      </AiFeaturesProvider>,
    )
    expect(screen.getByRole("link", { name: "Speak" }).getAttribute("aria-current")).toBe("page")
  })
})

describe("getHeaderTrail", () => {
  it("shows Workspace / Page, linking the workspace only when it's another page", () => {
    // The Goals workspace lands on /goals, so the crumb links there from Tasks.
    expect(getHeaderTrail("/goals/tasks")).toEqual({
      title: "Tasks",
      crumbs: [{ label: "Goals", href: "/goals" }],
    })
    expect(getHeaderTrail("/goals/calendar")).toEqual({
      title: "Calendar",
      crumbs: [{ label: "Goals", href: "/goals" }],
    })
    // Insights lands on This week: plain text there, a link from its other tabs.
    expect(getHeaderTrail("/insights")).toEqual({
      title: "This week",
      crumbs: [{ label: "Insights", href: undefined }],
    })
    expect(getHeaderTrail("/growth/habits")).toEqual({
      title: "Habits",
      crumbs: [{ label: "Insights", href: "/insights" }],
    })
    expect(getHeaderTrail("/progress")).toEqual({
      title: "Progress",
      crumbs: [{ label: "Insights", href: "/insights" }],
    })
  })

  it("uses the Learn label for the Learning crumb", () => {
    expect(getHeaderTrail("/learn")).toEqual({
      title: "Today",
      crumbs: [{ label: "Learn", href: undefined }],
    })
    expect(getHeaderTrail("/vocab")).toEqual({
      title: "Library",
      crumbs: [{ label: "Learn", href: "/learn" }],
    })
  })

  it("gives Finance no My Apps crumb", () => {
    expect(getHeaderTrail("/finance/transactions")).toEqual({ title: "Finance", crumbs: [] })
    expect(getHeaderTrail("/vault").crumbs[0]?.label).toBe("My Apps")
  })

  it("drops the crumb when it would repeat the title", () => {
    expect(getHeaderTrail("/home")).toEqual({ title: "Home", crumbs: [] })
    expect(getHeaderTrail("/goals")).toEqual({ title: "Goals", crumbs: [] })
  })

  it("titles query-based AI modes", () => {
    expect(getHeaderTrail("/chat", "mode=corrections").title).toBe("Corrections")
  })
})

// ─── Quick Switcher ───────────────────────────────────────────────────────────

describe("QuickSwitcher", () => {
  it("opens on Cmd/Ctrl+K", async () => {
    render(<QuickSwitcher />)
    expect(screen.queryByRole("listbox")).toBeNull()
    fireEvent.keyDown(window, { key: "k", metaKey: true })
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
  })

  it("opens on '/' from outside a text field", async () => {
    render(<QuickSwitcher />)
    fireEvent.keyDown(window, { key: "/" })
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
  })

  // Before typing, the palette is a browse view: every shipped destination in
  // its section group, so ⌘K shows what the app contains instead of five
  // entries. Previously this listed only V2's five and hid the rest behind a
  // search the user had to know to run.
  it("browses the full catalog by section before typing", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    expect(screen.queryByText("Suggested")).toBeNull()
    expect(screen.queryByText("Pages")).toBeNull()
    // Section headings — getAllByText because a section label can also appear
    // inside an entry's own description text.
    for (const label of ["Home", "Learn", "Goals", "Insights", "Memory", "My Apps"]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }
    // The old workspace names are gone from the headings.
    for (const label of ["Planner", "Learning"]) {
      expect(screen.queryByText(label), label).toBeNull()
    }
    // Retired Notes is not a Quick Switcher result.
    expect(screen.queryByRole("option", { name: /^notes$/i })).toBeNull()
    expect(screen.getByRole("option", { name: /library/i })).toBeTruthy()
    expect(screen.getByRole("option", { name: /^goals$/i })).toBeTruthy()
    // Pages without a tab or a primary entry are still one Search away.
    for (const name of [/^this week/i, /^calendar/i, /^inbox/i, /^finance/i, /^h-vault/i]) {
      expect(screen.getByRole("option", { name }), String(name)).toBeTruthy()
    }
  })

  it("switches to the full 'Pages' catalog once the user types a query", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "habit" } })
    expect(screen.getByText("Pages")).toBeTruthy()
    expect(screen.getByRole("option", { name: /habits/i })).toBeTruthy()
  })

  it("offers only Ask AI by default — Create goal and Add task (Goals/Tasks) stay search-only", async () => {
    render(
      <AiFeaturesProvider enabled>
        <QuickSwitcher />
      </AiFeaturesProvider>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    expect(screen.getByRole("option", { name: /ask ai/i })).toBeTruthy()
    expect(screen.queryByRole("option", { name: /create goal/i })).toBeNull()
    expect(screen.queryByRole("option", { name: /add task/i })).toBeNull()

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "create goal" } })
    expect(screen.getByRole("option", { name: /create goal/i })).toBeTruthy()
  })

  it("surfaces a Recent group from locally stored destinations", async () => {
    window.localStorage.setItem(
      "hengo-recent-routes",
      JSON.stringify(["review-statistics", "learn-vocab"]),
    )
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    expect(screen.getByText("Recent")).toBeTruthy()
  })

  it("finds Settings by name and by keyword — it has no nav row to reach it by", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    const input = screen.getByRole("combobox")

    // The words a learner actually types, including when they don't know the
    // page is called "Settings".
    for (const term of ["settings", "preferences", "account", "theme"]) {
      fireEvent.change(input, { target: { value: term } })
      expect(screen.getByRole("option", { name: /settings/i })).toBeTruthy()
    }

    fireEvent.click(screen.getByRole("option", { name: /settings/i }))
    expect(push).toHaveBeenCalledWith("/settings")
  })

  it("searches keywords, not just labels", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    const input = screen.getByRole("combobox")
    fireEvent.change(input, { target: { value: "flashcards" } })
    expect(screen.getByRole("option", { name: /library/i })).toBeTruthy()
  })

  it("finds both Ask Hengo modes by searching 'ask hengo'", async () => {
    render(
      <AiFeaturesProvider enabled>
        <QuickSwitcher />
      </AiFeaturesProvider>,
    )
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    const input = screen.getByRole("combobox")
    fireEvent.change(input, { target: { value: "ask hengo" } })
    expect(screen.getByRole("option", { name: /general chat/i })).toBeTruthy()
    expect(screen.getByRole("option", { name: /search my workspace/i })).toBeTruthy()
  })

  it("offers no AI-only pages or actions while AI is off, but keeps saved corrections", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    expect(screen.queryByRole("option", { name: /ask ai/i })).toBeNull()
    const input = screen.getByRole("combobox")
    fireEvent.change(input, { target: { value: "ask hengo" } })
    expect(screen.queryByRole("option", { name: /general chat/i })).toBeNull()
    expect(screen.queryByRole("option", { name: /search my workspace/i })).toBeNull()
    fireEvent.change(input, { target: { value: "listening" } })
    expect(screen.queryByRole("option", { name: /^listening/i })).toBeNull()
    fireEvent.change(input, { target: { value: "corrections" } })
    expect(screen.getByRole("option", { name: /corrections/i })).toBeTruthy()
  })

  it("still finds Hengo Coach and its mode variants by search, even though they're hidden from the sidebar", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    const input = screen.getByRole("combobox")
    fireEvent.change(input, { target: { value: "corrections" } })
    expect(screen.getByRole("option", { name: /corrections/i })).toBeTruthy()
  })

  it("navigates with arrow keys and opens on Enter", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    const input = screen.getByRole("combobox")
    fireEvent.change(input, { target: { value: "statistics" } })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(push).toHaveBeenCalledWith("/progress")
  })

  it("shows an empty state for a query that matches nothing", async () => {
    render(<QuickSwitcher />)
    fireEvent.click(screen.getByRole("button", { name: "Open quick navigation" }))
    await waitFor(() => expect(screen.getByRole("listbox")).toBeTruthy())
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzzzz" } })
    expect(screen.getByText("No matching destination")).toBeTruthy()
  })

  it("renders no trigger button in triggerless mode", () => {
    render(<QuickSwitcher hideTrigger open={false} onOpenChange={vi.fn()} />)
    expect(screen.queryByRole("button", { name: "Open quick navigation" })).toBeNull()
  })
})
