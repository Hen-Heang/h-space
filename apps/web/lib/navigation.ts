import {
  BarChart3,
  BookOpen,
  BookOpenText,
  Bot,
  BrainCircuit,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Compass,
  Drama,
  GraduationCap,
  Headphones,
  History,
  Home,
  Inbox,
  Languages,
  LayoutGrid,
  ListChecks,
  Map,
  MessageCircle,
  MessagesSquare,
  Mic,
  NotebookPen,
  RotateCcw,
  ScanText,
  Settings,
  Smile,
  Sparkles,
  Sprout,
  Sunrise,
  Target,
  Trophy,
  Vault,
  WalletCards,
  Wand2,
  Zap,
  LayoutDashboard,
  ChartLine,
  BookHeart,
  Dumbbell,
  Gift,
} from "lucide-react"

import { isNotesEnabled } from "./feature-flags"

/**
 * Long-form Notes is retired unless NEXT_PUBLIC_FEATURE_NOTES=true (see
 * `isNotesEnabled`). Read once: `NEXT_PUBLIC_*` is inlined at build time.
 */
const NOTES_ENABLED = isNotesEnabled()

// Single source of truth for the whole nav surface — desktop sidebar, tablet
// rail, mobile bottom bar, the "More" sheet, and the Quick Switcher all render
// from this file. Adding a new module later (Career, Fitness, …) means adding
// one section entry here, not touching the shell components.

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * How a route is matched to a nav item. Split out from `href` so query-string
 * destinations (`/chat?mode=analyze`) can be told apart from their bare
 * pathname sibling (`/chat`) — pathname-only matching cannot do that.
 */
export type NavMatch = {
  pathname: string
  /** Every entry must be present in the URL with exactly this value. */
  query?: Record<string, string>
  /**
   * Query keys that must be ABSENT for the item to be active. Lets `/chat`
   * stay inactive while `/chat?mode=analyze` is the current route, so only one
   * AI mode is ever highlighted.
   */
  absentQuery?: string[]
  /** Whether nested routes (`/goals/create`) activate this item. Default true. */
  includeChildren?: boolean
  /**
   * Active whenever the current route belongs to this section, regardless of
   * URL prefix. For hub items that represent a whole section (e.g. mobile's
   * Learn tab) whose child routes (`/practice`, `/korean-coach`, …) don't
   * share a common path with the hub itself.
   */
  sectionId?: NavSectionId
  /**
   * Extra route prefixes that also activate the item — for a hub whose child
   * routes live elsewhere but whose section holds unrelated siblings too, so
   * `sectionId` would over-match (e.g. Progress → /statistics, but not
   * Recovery).
   */
  alsoPathnames?: string[]
  /**
   * Prefixes whose nested routes (but not the prefix itself) also activate
   * the item — e.g. Library owns `/learn/[lessonId]` while `/learn` is Today.
   */
  childPathnames?: string[]
}

export type NavItem = {
  /** Stable identity — never derive identity from `href`. */
  id: string
  href: string
  label: string
  /** Tighter label for the mobile bottom bar / tablet rail. */
  shortLabel?: string
  icon: React.ElementType
  /**
   * Tailwind text-color utility applied to the icon only (never the label),
   * so each destination reads as its own purpose at a glance instead of one
   * flat neutral tone. Full literal classes only (e.g. "text-sky-500") —
   * never construct these dynamically, Tailwind's scanner needs the literal
   * string. Omit for utility items (Settings, `soon` placeholders) that
   * should stay neutral.
   */
  color?: string
  description?: string
  /** Extra search terms for the Quick Switcher. */
  keywords?: string[]
  soon?: boolean
  match?: NavMatch
  /**
   * Whether this item is a standalone destination that can claim its own
   * active state from a parent's prefix match (see `navPathnames`). Defaults
   * to true. `false` marks a hub child — Planner's Overview/Tasks, Learning's
   * modules — whose parent should stay lit while it is open.
   *
   * It no longer decides chrome visibility: the global sidebar shows only the
   * workspaces in `workspaceNavItems`, and per-workspace pages are listed in
   * `workspaceTabs`. Never remove an item from `navSections` to hide it; that
   * would break route matching, page titles, and the Quick Switcher.
   */
  showInSidebar?: boolean
}

export type NavSectionId = "today" | "learn" | "plan" | "grow" | "memory" | "apps" | "ai"

export type NavSection = {
  id: NavSectionId
  label: string
  icon: React.ElementType
  /** Tailwind text-color utility for the section's own icon — see `NavItem.color`. */
  color: string
  /** Where the rail / switcher lands when the section itself is clicked. */
  href: string
  items: NavItem[]
}

// ─── Standalone destinations ──────────────────────────────────────────────────

export const todayItem: NavItem = {
  id: "today",
  href: "/home",
  label: "Home",
  shortLabel: "Home",
  icon: Home,
  color: "text-blue-500",
  description: "Your daily dashboard",
  keywords: ["home", "today", "dashboard", "start", "overview"],
  // /home has no children; keep the match tight so nothing else lights it up.
  match: { pathname: "/home", includeChildren: false },
}

// `/account` is a legacy alias for this same page (`app/(main)/account/page.tsx`
// re-exports the Settings component) — kept working for old links/bookmarks,
// but deliberately has no nav item of its own. Settings itself has no sidebar
// row either — it's reached through the ProfileMenu ("Account" trigger) on
// every surface, so it never sits redundantly next to that same menu.
export const settingsItem: NavItem = {
  id: "settings",
  href: "/settings",
  label: "Settings",
  icon: Settings,
  keywords: ["preferences", "account", "profile", "theme"],
}

// "Ask Hengo" is the "ai" section's label. It has no top-bar button, sidebar
// row or bottom tab (paid AI is off by default, MIN-08); `/chat` and its modes
// stay real routes, reached through the Quick Switcher and the More sheet's
// full list. Mode switching happens inside `/chat`.
export const ASK_HENGO_LABEL = "Ask Hengo"
export const ASK_HENGO_HREF = "/chat"

// General chat — the default assistant mode. The ids and routes are stored
// state and bookmarks: `ai-chat` / `/chat` stay as they are.
export const aiCoachItem: NavItem = {
  id: "ai-chat",
  href: ASK_HENGO_HREF,
  label: "General chat",
  shortLabel: "Chat",
  icon: MessageCircle,
  color: "text-teal-500",
  description: "Ask questions, draft replies, and brainstorm",
  keywords: ["ask hengo", "ai", "coach", "hengo", "chat", "ask", "assistant", "korean", "speaking"],
  // Bare /chat only — the mode variants below own their own active state.
  match: { pathname: "/chat", absentQuery: ["mode"] },
  showInSidebar: false,
}

// Search my workspace — the assistant's mode that answers from the user's
// own saved data (memory mode, `app/api/ai/memory/ask`). Kept as its own
// destination (searchable, linkable) because it answers a different question
// ("what have I saved") than General chat. Id and route are unchanged.
export const askHengoItem: NavItem = {
  id: "memory-ask-hengo",
  href: "/chat?mode=memory",
  label: "Search my workspace",
  shortLabel: "Search workspace",
  icon: BrainCircuit,
  color: "text-sky-500",
  description: NOTES_ENABLED
    ? "Ask about your saved notes, inbox captures, and journal"
    : "Ask about your inbox captures, journal, goals, and memories",
  keywords: [
    "ask hengo",
    "memory",
    "ask",
    "second brain",
    "recall",
    "remember",
    "search",
    "workspace",
    "notes",
    "inbox",
  ],
  match: { pathname: "/chat", query: { mode: "memory" } },
  showInSidebar: false,
}

/**
 * The "Memory" workspace: what Hengo remembers about you, browsable on its
 * own (distinct from the *action* of asking — see `askHengoItem` above). A
 * real, searchable, deep-linkable route — just with no dedicated row in any
 * nav chrome (sidebar, rail, bottom bar) since the whole "memory" section has
 * none. Reachable via Quick Switcher (desktop) and the More sheet's Memory
 * group (mobile).
 */
export const memoryHubItem: NavItem = {
  id: "memory-hub",
  href: "/ask-hengo/memories",
  label: "Memories",
  icon: BrainCircuit,
  color: "text-indigo-500",
  description: "Facts Hengo remembers from your notes, goals, habits, and journal",
  keywords: ["memory", "memories", "second brain", "notes", "recall", "context"],
  showInSidebar: false,
}

/**
 * Saved ideas, tasks, and phrases waiting to be organized. Lives under "Plan"
 * — it's where a stray idea becomes a goal or task. Route and data untouched:
 * still `/inbox`, same `lib/api/inbox.ts` backing. (The Quick capture
 * dialog that wrote into it was removed on 2026-12-11.)
 */
export const inboxItem: NavItem = {
  id: "plan-inbox",
  href: "/inbox",
  label: "Inbox",
  icon: Inbox,
  color: "text-fuchsia-500",
  description: "Saved ideas, tasks, and phrases to organize",
  keywords: ["inbox", "idea", "second brain", "triage"],
}

/**
 * Freeform notes. No sidebar/rail/bottom-nav row of its own — Hengo is not a
 * general notes app, so Notes is a real, preserved, searchable route reached
 * via Quick Switcher or the More sheet's Memory group, not a primary nav
 * destination. Data and route untouched: still `/notes`.
 */
export const notesItem: NavItem = {
  id: "memory-notes",
  href: "/notes",
  label: "Notes",
  icon: NotebookPen,
  color: "text-violet-400",
  keywords: ["note", "scratchpad", "ideas"],
  showInSidebar: false,
}

/**
 * Growth › Progress (2026-12-10): Stats · Achievements · Timeline on one page
 * (`?tab=`), replacing /statistics, /achievements, /timeline and /history
 * (Stats › Korean, `?part=korean`). The old URLs redirect here.
 */
export const progressHubItem: NavItem = {
  id: "grow-progress",
  href: "/progress",
  label: "Progress",
  icon: BarChart3,
  color: "text-sky-500",
  description: "Stats, achievements, and your timeline",
  // Deliberately no "statistics"/"stats" keyword — Statistics itself already
  // carries those, and duplicating them here would make it rank behind this
  // hub for a search that should go straight to the page.
  keywords: ["progress", "achievements", "badges", "xp", "level", "timeline"],
  match: { pathname: "/progress", alsoPathnames: ["/statistics", "/achievements"] },
}

/**
 * Insights › This week (Hengo V2, 2026-12-26): tasks completed, learning and
 * goal progress over seven days, plus the weekly reflection. Recovery's own
 * "Insights" screen is a different page (`/growth/recovery/insights`).
 */
export const insightsItem: NavItem = {
  id: "grow-insights",
  href: "/insights",
  label: "This week",
  icon: ChartLine,
  color: "text-emerald-500",
  description: "Your week: tasks, learning, goals, and a short reflection",
  keywords: ["insights", "week", "weekly", "review", "reflection", "summary", "analytics"],
}

/**
 * Korean correction history. Listed under Learning, but the page is Growth ›
 * Progress › Stats › Korean since 2026-12-10 (`/history` redirects there).
 */
export const historyItem: NavItem = {
  id: "history-hub",
  href: "/progress?part=korean",
  label: "History",
  icon: History,
  color: "text-amber-500",
  description: "Corrections, patterns, and streaks over time",
  keywords: ["history", "activity", "log", "past", "sessions"],
  // Only its old path: Progress owns /progress, so it lights Growth.
  match: { pathname: "/history" },
}

// Timeline is Growth › Progress › Timeline since 2026-12-10 (`/timeline`
// redirects there); the Memory section still lists it.
const timelineItem: NavItem = {
  id: "review-timeline",
  href: "/progress?tab=timeline",
  label: "Timeline",
  icon: CalendarClock,
  color: "text-orange-500",
  description: "Everything you did, day by day",
  keywords: ["timeline", "activity", "journal", "habits", "tasks", "day", "week", "month"],
  // Only its old path: Progress owns /progress, so it lights Growth.
  match: { pathname: "/timeline" },
  showInSidebar: false,
}

/** The in-app catalog of the projects H-Space links to (`lib/projects.ts`). */
export const appsItem: NavItem = {
  id: "apps-catalog",
  href: "/apps",
  label: "My Apps",
  icon: LayoutGrid,
  color: "text-cyan-500",
  description: "The applications in H-Space and what each one solves",
  keywords: ["apps", "projects", "portfolio", "catalog"],
}

/**
 * H-Vault — saved accounts with optional passwords, encrypted in the browser
 * (docs/h-vault.md). An internal app inside the My Apps workspace.
 */
export const vaultItem: NavItem = {
  id: "apps-vault",
  href: "/vault",
  label: "H-Vault",
  icon: Vault,
  color: "text-cyan-600",
  description: "Which email or username you use for each service",
  keywords: ["vault", "accounts", "logins", "username", "email", "bitwarden", "services"],
}

// ─── Sections ─────────────────────────────────────────────────────────────────

export const navSections: NavSection[] = [
  {
    id: "today",
    label: "Home",
    icon: Home,
    color: "text-blue-500",
    href: todayItem.href,
    items: [todayItem],
  },
  {
    // The Learning workspace. Korean is its only module today, so the items
    // keep their Korean-specific names.
    id: "learn",
    label: "Learn",
    icon: GraduationCap,
    color: "text-violet-500",
    // Lands on Today (2026-12-11): the daily mission and the next lesson are
    // the one place to start. Library (`/vocab`) is its second tab.
    href: "/learn",
    // Learning has three tabs since 2026-12-10 — Today (/learn), Library
    // (/vocab) and Speak (/korean-coach) — listed first so they win the
    // header title (getActiveNavItem: first match). Every older page keeps
    // its entry (and id) below, pointing at the place it now lives, so the
    // Quick Switcher, titles and route matching still find it.
    items: [
      {
        id: "learn-hub",
        href: "/learn",
        label: "Today",
        icon: Sparkles,
        color: "text-violet-500",
        description: "Today's practice, one step at a time",
        keywords: ["learn", "hub", "korean", "today", "practice", "daily", "mission"],
        // Lesson pages (/learn/[lessonId]) belong to the Library.
        // Exact only, plus the old /practice redirect stub.
        match: { pathname: "/learn", includeChildren: false, alsoPathnames: ["/practice"] },
        showInSidebar: false,
      },
      {
        id: "learn-vocab",
        href: "/vocab",
        label: "Library",
        icon: BookOpen,
        color: "text-amber-500",
        description: "Words, phrases, grammar, reading, and mistakes",
        keywords: ["words", "vocabulary", "srs", "review", "flashcards", "korean", "library"],
        // Phrasebook collections and practice, reading units and grammar
        // lessons still have their own pages; they belong to the Library.
        match: {
          pathname: "/vocab",
          alsoPathnames: ["/phrasebook", "/reading"],
          childPathnames: ["/learn"],
        },
        showInSidebar: false,
      },
      {
        id: "learn-korean-coach",
        href: "/korean-coach",
        label: "Speak",
        icon: Mic,
        color: "text-rose-500",
        description: "Korean Coach, listening, scenarios, and exam prep",
        keywords: ["voice", "speaking", "listening", "workplace", "korean", "coach", "speak"],
        // Exam Prep's drills and script stay at /interview/*; /listening and
        // /scenarios are redirect stubs into Speak.
        match: {
          pathname: "/korean-coach",
          alsoPathnames: ["/interview", "/listening", "/scenarios"],
        },
        showInSidebar: false,
      },
      {
        id: "learn-practice",
        href: "/learn",
        label: "Practice",
        icon: Dumbbell,
        color: "text-violet-500",
        description: "Today's Korean practice session",
        keywords: ["learn", "korean", "daily", "drill", "speaking"],
        match: { pathname: "/learn", includeChildren: false },
        showInSidebar: false,
      },
      {
        id: "learn-phrasebook",
        href: "/vocab?type=phrases",
        label: "Phrasebook",
        icon: MessagesSquare,
        color: "text-sky-500",
        description: "Workplace and daily-life Q&A practice",
        keywords: [
          "phrasebook",
          "phrases",
          "questions",
          "answers",
          "workplace",
          "qa",
          "speaking",
          "listening",
          "korean",
        ],
        showInSidebar: false,
      },
      {
        id: "learn-foundations",
        href: "/vocab?type=grammar",
        label: "Foundations",
        icon: Languages,
        color: "text-indigo-500",
        description: "Hangul and grammar basics, lesson by lesson",
        keywords: ["grammar", "hangul", "basics", "korean"],
        showInSidebar: false,
      },
      {
        id: "learn-reading",
        href: "/vocab?type=reading",
        label: "Reading",
        icon: BookOpenText,
        color: "text-teal-500",
        description: "Short passages with comprehension quizzes",
        keywords: ["articles", "comprehension", "korean"],
        showInSidebar: false,
      },
      {
        id: "learn-mistakes",
        href: "/vocab?type=mistakes",
        label: "Mistakes",
        icon: RotateCcw,
        color: "text-amber-500",
        description: "Corrections saved from your practice",
        keywords: ["mistakes", "corrections", "notebook", "errors", "korean"],
        showInSidebar: false,
      },
      {
        id: "learn-listening",
        href: "/korean-coach?section=listening",
        label: "Listening",
        icon: Headphones,
        color: "text-cyan-500",
        keywords: ["audio", "dictation", "korean"],
        showInSidebar: false,
      },
      {
        id: "learn-scenarios",
        href: "/korean-coach?section=scenarios",
        label: "Scenarios",
        icon: Drama,
        color: "text-pink-500",
        description: "Role-play real situations by voice or in a text chat",
        keywords: ["roleplay", "workplace", "situations", "korean"],
        showInSidebar: false,
      },
      {
        id: "learn-interview",
        href: "/korean-coach?section=exam",
        label: "Exam Prep",
        icon: GraduationCap,
        color: "text-orange-500",
        description: "Mock interview, drills, and your exam script",
        keywords: ["topik", "interview", "test", "exam"],
        showInSidebar: false,
      },
      historyItem,
    ],
  },
  {
    // "Plan" answers "what do I want to achieve, and what tasks will get me
    // there?" — Overview/Tasks are real routes (hidden from the sidebar/rail
    // like Learn's children above) reached via the Goals hub's own local tab
    // nav (see components/goals/hub/GoalsHubNav) rather than separate nav
    // rows. Overview and Tasks are listed before Goals so getActiveNavItem
    // (first match wins) resolves their more specific title instead of the
    // parent's — see the navPathnames note below for why they can share the
    // /goals prefix with the parent without losing bottom-tab/sidebar
    // highlighting. Inbox lives here too (not a "Memory" browsing tool — it's
    // where a stray idea becomes a goal or task).
    id: "plan",
    // "Goals" since Hengo V2 (2026-12-26); the id stays "plan" (stored
    // last-visited state). Home answers "what do I do today", so this
    // workspace lands on the goals themselves. Tasks is its second tab and
    // every /goals/* URL keeps working.
    label: "Goals",
    icon: Target,
    color: "text-sky-500",
    href: "/goals",
    items: [
      {
        id: "goals-overview",
        href: "/goals/overview",
        label: "Overview",
        icon: LayoutDashboard,
        color: "text-sky-500",
        description: "Snapshot of your active goals, deadlines, and progress",
        keywords: ["overview", "summary", "snapshot", "dashboard", "progress"],
        showInSidebar: false,
      },
      {
        id: "goals-tasks",
        href: "/goals/tasks",
        label: "Tasks",
        icon: ClipboardList,
        color: "text-blue-500",
        description: "Today's tasks across every goal",
        keywords: ["tasks", "today", "todo", "checklist"],
        showInSidebar: false,
      },
      {
        id: "goals-goals",
        href: "/goals",
        label: "Goals",
        icon: Target,
        color: "text-emerald-600",
        keywords: ["goal", "objective", "outcome", "plan"],
        // /goals/calendar is its own visible item; keep it from also lighting
        // up Goals. Overview/Tasks are hidden items, so they no longer shadow
        // this prefix match — see the navPathnames fix below.
        match: { pathname: "/goals", includeChildren: true },
      },
      {
        // One of the Planner's local tabs (`workspaceTabs.plan`).
        // `showInSidebar` deliberately stays unset (true): flipping it would
        // drop this href out of `navPathnames`, breaking the sibling-wins
        // exclusion `goals-goals` relies on above.
        id: "goals-calendar",
        href: "/goals/calendar",
        label: "Calendar",
        icon: CalendarDays,
        color: "text-cyan-500",
        keywords: ["schedule", "week", "month", "task", "deadline", "project"],
      },
      inboxItem,
      {
        id: "goals-roadmap",
        href: "/roadmap",
        label: "Roadmap",
        icon: Map,
        color: "text-lime-500",
        description: "Your long-term, phase-by-phase learning/career plan",
        keywords: ["milestones", "phases", "timeline", "long-term", "planning"],
        // Not a primary nav destination — it's a long-term planning tool
        // reachable from the Learning hub's Library (RoadmapLibraryItem) and
        // search/More sheet. Route and localStorage data are untouched.
        showInSidebar: false,
      },
    ],
  },
  {
    // "Grow" absorbs the old "Progress" workspace (Review/Achievements/
    // Statistics, merged into one `progressHubItem` row — see the comment on
    // that item) alongside Recovery/Habits/Journal. Progress is the only one
    // of these that keeps its own sidebar/rail row; Recovery and Journal are
    // unused day-to-day and stay hidden (`showInSidebar: false`) like Habits
    // and the three merged Progress routes — all real routes at their
    // original URLs with their own data untouched, same pattern as Plan's
    // Overview/Tasks.
    id: "grow",
    // "Insights" since Hengo V2 (2026-12-26): the week at a glance, with
    // Progress, Reflect, Habits and Recovery as its tabs. The id stays "grow"
    // (stored last-visited state); `/growth` still redirects to Habits.
    label: "Insights",
    icon: ChartLine,
    color: "text-emerald-500",
    href: "/insights",
    items: [
      insightsItem,
      {
        // The old Growth landing page, now a redirect to Habits. Kept (with
        // its id) for saved links; exact match only, so it never claims the
        // child routes below.
        id: "growth-hub",
        href: "/growth/habits",
        label: "Growth",
        icon: Sprout,
        color: "text-emerald-500",
        description: "Habits, reflection, and progress in one place",
        keywords: ["growth", "habits", "journal", "progress", "reflection"],
        match: { pathname: "/growth", includeChildren: false },
        showInSidebar: false,
      },
      {
        id: "growth-habits",
        href: "/growth/habits",
        label: "Habits",
        icon: ListChecks,
        color: "text-emerald-500",
        keywords: ["habit", "streak", "routine", "check-in"],
        showInSidebar: false,
      },
      {
        id: "growth-recovery",
        href: "/growth/recovery",
        label: "Recovery",
        icon: Compass,
        color: "text-cyan-600",
        keywords: ["recovery", "urge", "trigger", "pause", "plan", "habit", "streak", "check-in"],
        showInSidebar: false,
      },
      {
        // Reflect: the journal plus Morning, Evening and Weekly templates
        // (`?template=`), which replaced /review/* on 2026-12-10.
        id: "growth-journal",
        href: "/growth/journal",
        label: "Reflect",
        icon: BookHeart,
        color: "text-amber-500",
        description: "Journal, plus morning, evening and weekly reviews",
        keywords: ["journal", "reflection", "mood", "energy", "gratitude", "diary", "review"],
        match: { pathname: "/growth/journal", alsoPathnames: ["/review"] },
        showInSidebar: false,
      },
      progressHubItem,
      {
        id: "review-hub",
        href: "/growth/journal?template=morning",
        label: "Review",
        icon: Sunrise,
        color: "text-orange-500",
        description: "Morning brief, evening review, weekly review",
        keywords: ["review", "morning", "evening", "weekly", "brief", "reflection", "summary"],
        showInSidebar: false,
      },
      {
        id: "review-achievements",
        href: "/progress?tab=achievements",
        label: "Achievements",
        icon: Trophy,
        color: "text-yellow-500",
        keywords: ["badges", "xp", "level", "progress"],
        showInSidebar: false,
      },
      {
        id: "review-statistics",
        href: "/progress",
        label: "Statistics",
        icon: ChartLine,
        color: "text-indigo-500",
        keywords: ["stats", "charts", "analytics", "progress"],
        showInSidebar: false,
      },
      { id: "growth-deep-work", href: "/growth/focus", label: "Deep Work", icon: Zap, soon: true },
      { id: "growth-mood", href: "/growth/mood", label: "Mood", icon: Smile, soon: true },
      { id: "growth-rewards", href: "/growth/rewards", label: "Rewards", icon: Gift, soon: true },
    ],
  },
  // Notes: what you've written down and what Hengo remembers —
  // freeform Notes, the Memories hub (facts extracted from notes/goals/
  // habits/journal), and the cross-app Timeline. The "memory" id is kept
  // because last-visited tracking stores it in localStorage.
  // With Notes retired (`isNotesEnabled()` false, the default since
  // 2026-11-10) the workspace is "Memory": Memories · Timeline, and the
  // Notes item leaves the registry, so no menu, tab or Quick Switcher result
  // links to it.
  NOTES_ENABLED
    ? {
        id: "memory",
        label: "Notes",
        icon: NotebookPen,
        color: "text-indigo-500",
        href: notesItem.href,
        items: [notesItem, memoryHubItem, timelineItem],
      }
    : {
        id: "memory",
        label: "Memory",
        icon: BrainCircuit,
        color: "text-indigo-500",
        href: memoryHubItem.href,
        items: [memoryHubItem, timelineItem],
      },
  {
    id: "apps",
    label: "My Apps",
    icon: LayoutGrid,
    color: "text-cyan-500",
    href: appsItem.href,
    items: [
      appsItem,
      vaultItem,
      {
        // The one Finance entry point: Luyra's finance screens, now inside
        // H-Space at /finance (docs/LUYRA_MIGRATION.md). Covers /finance/* so
        // every finance page keeps it lit. The id stays "apps-luyra" (stored
        // nav state). There is no My Apps card or external Luyra link; this
        // item is the way into Finance. The name "Luyra" is no longer shown
        // to users (2026-12-07).
        id: "apps-luyra",
        href: "/finance",
        label: "Finance",
        icon: WalletCards,
        color: "text-emerald-500",
        description: "Income, expenses, budgets, savings, and reports",
        keywords: ["finance", "money", "budget", "transactions", "savings"],
      },
    ],
  },
  {
    // Ask Hengo: General chat, Search my workspace, and the Korean tools.
    // All share `/chat`; `NavMatch` query rules keep exactly one of them
    // active. The id stays "ai" (stored last-visited state).
    id: "ai",
    label: ASK_HENGO_LABEL,
    icon: Bot,
    color: "text-teal-500",
    href: aiCoachItem.href,
    items: [
      aiCoachItem,
      askHengoItem,
      {
        id: "ai-analyze",
        href: "/chat?mode=analyze",
        label: "Analyze",
        icon: ScanText,
        color: "text-blue-500",
        keywords: ["ai", "analyze", "breakdown", "explain"],
        match: { pathname: "/chat", query: { mode: "analyze" } },
        showInSidebar: false,
      },
      {
        id: "ai-generate",
        href: "/chat?mode=generate",
        label: "Generate",
        icon: Wand2,
        color: "text-violet-500",
        keywords: ["ai", "generate", "create", "draft"],
        match: { pathname: "/chat", query: { mode: "generate" } },
        showInSidebar: false,
      },
      {
        id: "ai-corrections",
        href: "/chat?mode=corrections",
        label: "Corrections",
        icon: RotateCcw,
        color: "text-amber-500",
        keywords: ["ai", "mistakes", "corrections", "fix", "grammar"],
        match: { pathname: "/chat", query: { mode: "corrections" } },
        showInSidebar: false,
      },
    ],
  },
]

/** Sections that get their own rail/sidebar entry (Today is rendered on its own). */
export const primarySections: NavSection[] = navSections.filter((s) => s.id !== "today")

/** Every navigable item in the app, including Settings. */
export const allNavItems: NavItem[] = [...navSections.flatMap((s) => s.items), settingsItem]

// Only items that actually get their own sidebar/rail/bottom-nav row can
// "shadow" a parent's prefix match (see the sibling-wins comment below).
// Hidden hub children (showInSidebar: false — Learn's practice/vocab/etc.,
// Plan's overview/tasks/roadmap, Grow's review/achievements/statistics)
// have no separate row to hand the highlight to, so excluding them here lets
// the parent (e.g. the Goals bottom tab) stay lit while browsing them instead
// of going dark.
const navPathnames = new Set(
  allNavItems.filter((item) => item.showInSidebar !== false).map((item) => linkPath(item.href)),
)

/** Look an item up by its stable id. Throws on typos at module-load time. */
export function navItem(id: string): NavItem {
  const found = allNavItems.find((item) => item.id === id)
  if (!found) throw new Error(`Unknown nav item id: ${id}`)
  return found
}

function section(id: NavSectionId): NavSection {
  return navSections.find((s) => s.id === id)!
}

// ─── Navigation layers ────────────────────────────────────────────────────────
//
// The registry above (`navSections`) covers every route and drives titles,
// breadcrumbs, active matching, and the Quick Switcher. What each surface
// *shows* is chosen from it in four small layers, so no shell component ever
// decides visibility itself:
//
//   1. `workspaceNavItems` + `toolNavItems` — the global sidebar / tablet rail:
//      the four destinations (Home, Goals, Learn, Insights), plus Settings.
//   2. `workspaceTabs` — each workspace's local navigation, rendered inside the
//      workspace by `WorkspaceTabs` (Goals: Goals · Tasks).
//   3. `mobileNavItems` — the four mobile bottom-bar tabs.
//   4. `secondaryNavItems` / `moreNavItems` — the account menu: Finance,
//      Memory, My Apps and the assistant, then Settings. Any other page is one
//      Search away (the Quick Switcher lists every shipped route).
//
// Entries in layers 1 and 3 represent a whole workspace, so they use a
// `sectionId` match: every route in that workspace (Calendar, `/vocab`,
// Memories, …) keeps its workspace lit.

/**
 * One global-nav entry per workspace, built from the section itself so the
 * label, icon, and landing route are defined once. `id` is prefixed so it
 * never collides with the registry item that shares the href.
 */
function workspaceEntry(id: NavSectionId, overrides: Partial<NavItem> = {}): NavItem {
  const s = section(id)
  return {
    id: `nav-${id}`,
    href: s.href,
    label: s.label,
    icon: s.icon,
    match: { pathname: linkPath(s.href), sectionId: id },
    ...overrides,
  }
}

/**
 * The global sidebar's primary group, in display order: Home, Goals, Learn,
 * Insights (Hengo V2, 2026-12-26). Finance, Memory, My Apps and Ask Hengo
 * keep every route — reachable through the account menu and the Quick
 * Switcher — they just have no primary entry. Notes, if switched back on
 * with NEXT_PUBLIC_FEATURE_NOTES, returns as a workspace as before.
 */
export const workspaceNavItems: NavItem[] = [
  // /home has no children, so a plain exact match is enough.
  workspaceEntry("today", {
    shortLabel: "Home",
    description: todayItem.description,
    match: todayItem.match,
  }),
  workspaceEntry("plan", { shortLabel: "Goals", description: "Goals, milestones, and tasks" }),
  workspaceEntry("learn", {
    shortLabel: "Learn",
    description: "Flashcards, vocabulary, and Korean practice",
  }),
  workspaceEntry("grow", {
    shortLabel: "Insights",
    description: "Your week, progress, reflections, and habits",
  }),
  ...(NOTES_ENABLED
    ? [workspaceEntry("memory", { description: "Notes, memories, and timeline" })]
    : []),
]

/**
 * The global sidebar's second group, under the divider: Settings only. The
 * assistant has no primary entry: `/chat` is reached through the Quick
 * Switcher or the account menu.
 */
export const toolNavItems: NavItem[] = [settingsItem]

/**
 * Mobile bottom bar: Home · Goals · Learn · Insights, the sidebar's order.
 * There is no fifth "More" tab; the header's account button opens the menu
 * (`MoreSheet`) with everything else.
 */
export const mobileNavItems: NavItem[] = ["nav-today", "nav-plan", "nav-learn", "nav-grow"].map(
  (id) => workspaceNavItems.find((item) => item.id === id)!,
)

/**
 * Destinations without a primary entry — one row each in the account menu
 * (desktop `ProfileMenu`, phone `MoreSheet`), so each is two taps away. Their
 * own pages (workspace tabs, hub links) lead on to every child route. Finance
 * sits in the My Apps section, so both rows match their own routes rather
 * than the whole section. Memory is left out while Notes is on: it is then a
 * workspace.
 */
export const secondaryNavItems: NavItem[] = [
  { ...navItem("apps-luyra"), id: "nav-finance", shortLabel: "Finance" },
  ...(NOTES_ENABLED ? [] : [workspaceEntry("memory", { description: "Memories and timeline" })]),
  workspaceEntry("apps", {
    description: "Your apps and H-Vault",
    match: { pathname: linkPath(appsItem.href), alsoPathnames: [linkPath(vaultItem.href)] },
  }),
  workspaceEntry("ai", { description: "Chat, search your workspace, Korean tools" }),
]

/**
 * The phone's account menu: any workspace without a tab, the secondary
 * destinations, then Settings. Deliberately short — any other page is one
 * Search away.
 */
export const moreNavItems: NavItem[] = [
  ...workspaceNavItems.filter(
    (item) => !mobileNavItems.includes(item) && !item.href.startsWith("http"),
  ),
  ...secondaryNavItems,
  ...toolNavItems,
]

/** Whether a route belongs to the account menu: no bottom tab owns it. */
export function isMoreRoute(pathname: string, searchParams?: NavSearchParams): boolean {
  return !mobileNavItems.some((item) => isNavigationItemActive({ pathname, searchParams, item }))
}

/**
 * Local navigation inside each workspace. Workspaces without an entry
 * (Overview, Ask Hengo) navigate with their own page content — the chat's
 * mode switcher. Learning's three tabs (Today · Library · Speak) hold every
 * Learning page as a section or filter; History and the weekday plan are in
 * Today's Library list. `WorkspaceTabs` matches without search params, so
 * Library stays lit on every chip and Speak on every section.
 */
export const workspaceTabs: Partial<Record<NavSectionId, NavItem[]>> = {
  // Goals · Tasks. Calendar ("Upcoming tasks") and the Inbox are task views
  // reached from the Tasks page; they keep their routes and Tasks stays lit
  // on them, so the tab row always shows where you are.
  plan: [
    navItem("goals-goals"),
    {
      ...navItem("goals-tasks"),
      match: { pathname: "/goals/tasks", alsoPathnames: ["/goals/calendar", "/inbox"] },
    },
  ],
  // Timeline moved into Growth › Progress (2026-12-10).
  memory: [...(NOTES_ENABLED ? ["memory-notes"] : []), "memory-hub"].map(navItem),
  // This week · Progress · Reflect · Habits · Recovery (Hengo V2). Recovery
  // has its own Today · Plan · Insights row.
  grow: [
    "grow-insights",
    "grow-progress",
    "growth-journal",
    "growth-habits",
    "growth-recovery",
  ].map(navItem),
  // Today · Library · Speak (2026-12-10). Speak is AI-only (`isAiOnlyHref`),
  // so `WorkspaceTabs` hides it while AI is off.
  learn: ["learn-hub", "learn-vocab", "learn-korean-coach"].map(navItem),
  apps: ["apps-catalog", "apps-vault"].map(navItem),
}

/**
 * The one tab that should read as current. A parent tab's prefix match can
 * overlap a sibling's (Goals' `/goals` vs Tasks' `/goals/tasks`), so when
 * several match, the most specific href wins.
 */
export function getActiveTab(
  tabs: NavItem[],
  pathname: string,
  searchParams?: NavSearchParams,
): NavItem | undefined {
  return tabs
    .filter((item) => isNavigationItemActive({ pathname, searchParams, item }))
    .sort((a, b) => linkPath(b.href).length - linkPath(a.href).length)[0]
}

// ─── Matching ─────────────────────────────────────────────────────────────────

/** Base href without its query string. */
export function linkPath(href: string): string {
  return href.split("?")[0]
}

/**
 * Whether a link leads to a page whose only job is to call the AI routes.
 * Used to hide those links while API-powered AI is off (SEC-01A, MIN-04;
 * `useAiEnabled`). The pages themselves stay and show an "AI is off" notice.
 * `/chat?mode=corrections` (saved corrections), Exam Prep
 * (`/korean-coach?section=exam`) and the Korean Coach history don't use AI
 * and stay visible.
 */
export function isAiOnlyHref(href: string): boolean {
  const path = linkPath(href)
  const mode = new URLSearchParams(href.split("?")[1] ?? "").get("mode")
  if (path === "/chat") return mode !== "corrections"
  // Learning › Speak: every section but Exam Prep needs AI, so the Speak tab
  // itself is hidden while AI is off.
  if (path === "/korean-coach") {
    return new URLSearchParams(href.split("?")[1] ?? "").get("section") !== "exam"
  }
  // Phrasebook speak and work-message practice are scored by AI.
  if (path === "/phrasebook/practice") return mode === "speak" || mode === "work"
  return (
    path === "/ask-hengo" ||
    path === "/listening" ||
    path.startsWith("/listening/") ||
    path === "/scenarios" ||
    path === "/korean-coach/listening" ||
    path.startsWith("/korean-coach/practice")
  )
}

/** Read-only view of the current query — accepts `URLSearchParams` or a plain object. */
export type NavSearchParams =
  URLSearchParams | Record<string, string | undefined> | string | null | undefined

function readParam(search: NavSearchParams, key: string): string | null {
  if (search == null) return null
  if (typeof search === "string") return new URLSearchParams(search).get(key)
  if (search instanceof URLSearchParams) return search.get(key)
  return search[key] ?? null
}

function resolveMatch(item: NavItem): NavMatch {
  if (item.match) return item.match
  const [pathname, query] = item.href.split("?")
  if (!query) return { pathname }
  const parsed: Record<string, string> = {}
  new URLSearchParams(query).forEach((value, key) => {
    parsed[key] = value
  })
  return { pathname, query: parsed }
}

/**
 * Query-aware active matching. Pure — no hooks — so the shell can pass in
 * `usePathname()` / `useSearchParams()` and tests can pass plain strings.
 */
export function isNavigationItemActive({
  pathname,
  searchParams,
  item,
}: {
  pathname: string
  searchParams?: NavSearchParams
  item: NavItem
}): boolean {
  if (item.soon) return false

  const match = resolveMatch(item)

  // Section-wide match — used by hub items whose child routes don't share a
  // URL prefix with the hub (e.g. mobile's Learn tab: `/korean-coach` and
  // `/reading` aren't under `/learn`, but should still light it up).
  if (match.sectionId) {
    return getSectionForPath(pathname, searchParams)?.id === match.sectionId
  }

  if (match.alsoPathnames?.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return true
  }
  if (match.childPathnames?.some((p) => pathname.startsWith(`${p}/`))) {
    return true
  }

  const includeChildren = match.includeChildren ?? true

  if (match.query) {
    for (const [key, value] of Object.entries(match.query)) {
      if (readParam(searchParams, key) !== value) return false
    }
  }
  if (match.absentQuery) {
    for (const key of match.absentQuery) {
      if (readParam(searchParams, key) != null) return false
    }
  }

  if (pathname === match.pathname) return true
  if (!includeChildren) return false
  if (!pathname.startsWith(`${match.pathname}/`)) return false

  // Prefix match — but if the current pathname is itself ANOTHER nav item's
  // exact path (e.g. "/goals/calendar" under "/goals", or
  // "/growth/recovery/log" under "/growth/recovery"), that more specific
  // sibling wins instead of both showing active. Sub-routes that aren't
  // themselves nav items (e.g. "/goals/create", "/goals/[id]") still match.
  // Excludes the item's own href so a deliberately loose match (e.g.
  // growth-journal: match.pathname "/growth/journal" with "/review" as an
  // also-pathname) doesn't shadow itself.
  return !(navPathnames.has(pathname) && linkPath(item.href) !== pathname)
}

/** Convenience wrapper used by non-query surfaces (Growth tabs, etc.). */
export function isLinkActive(pathname: string, href: string): boolean {
  const item = allNavItems.find((i) => i.href === href)
  if (item) return isNavigationItemActive({ pathname, item })
  return isNavigationItemActive({
    pathname,
    item: { id: href, href, label: href, icon: Home },
  })
}

/** Which section the current route belongs to, or undefined for /settings etc. */
export function getSectionForPath(
  pathname: string,
  searchParams?: NavSearchParams,
): NavSection | undefined {
  return navSections.find((section) =>
    section.items.some((item) => isNavigationItemActive({ pathname, searchParams, item })),
  )
}

/** The single nav item matching the current route — drives header titles. */
export function getActiveNavItem(
  pathname: string,
  searchParams?: NavSearchParams,
): NavItem | undefined {
  return allNavItems.find((item) => isNavigationItemActive({ pathname, searchParams, item }))
}

// ─── Shipped / coming-soon filters ────────────────────────────────────────────

/** Only shipped items — `soon` placeholders are surfaced separately. */
export function shippedItems(items: NavItem[]): NavItem[] {
  return items.filter((item) => !item.soon)
}

export function comingSoonItems(items: NavItem[]): NavItem[] {
  return items.filter((item) => item.soon)
}

// ─── Last-visited tracking ────────────────────────────────────────────────────

/** Plain route prefixes per section id, for `lib/last-visited.ts`. */
export const sectionRoutePrefixes: Record<string, string[]> = Object.fromEntries(
  primarySections.map((s) => [s.id, s.items.map((i) => linkPath(i.href))]),
)
