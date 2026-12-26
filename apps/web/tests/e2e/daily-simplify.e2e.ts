import { randomUUID } from "node:crypto"
import { mkdirSync } from "node:fs"

import { expect, test, type Page } from "@playwright/test"

import { financeFixture } from "./finance-fixtures"
import { answerSupabaseAuth, seedSyntheticSession, SYNTHETIC_USER_ID } from "./synthetic-session"

// Daily-workflow check for the simplified navigation — opt-in
// (`DAILY_SIMPLIFY=1`). Updated for Hengo V2 (Home · Goals · Learn · Insights,
// menu behind the header's avatar). Runs the owner's scenarios at 375px, 430px and 1440px against
// a small in-memory stand-in for Supabase REST, so writes persist across
// reloads and every page reads the same rows: a task completed on Home is the
// row goal detail reads after a reload. Synthetic data only; every request
// to a non-local host is aborted.
//
// Start the app with the stand-in for Supabase Auth (stub-supabase-auth.mjs
// says how), or every signed-in page redirects to /login. Then:
//
//   DAILY_SIMPLIFY=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:3100 \
//     PLAYWRIGHT_EXECUTABLE_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" \
//     npx playwright test daily-simplify --workers=1
//
// Screenshots land in test-results/daily-simplify/<DAILY_SIMPLIFY_LABEL ?? "after">/.
// `DAILY_SIMPLIFY_SHOTS_ONLY=1` only takes the screenshots (for a "before" run
// against a build without these changes).

const enabled = process.env.DAILY_SIMPLIFY === "1"
const shotsOnly = process.env.DAILY_SIMPLIFY_SHOTS_ONLY === "1"
// `DAILY_SIMPLIFY_EXPLORE=1` with `-g explore --headed` opens one signed-in
// desktop window on the synthetic test account and leaves it open to look
// around by hand (see the "explore" test at the end).
const explore = process.env.DAILY_SIMPLIFY_EXPLORE === "1"
const label = process.env.DAILY_SIMPLIFY_LABEL ?? "after"
const shotDir = `test-results/daily-simplify/${label}`

const USER_ID = SYNTHETIC_USER_ID
const GOAL_ID = "22222222-2222-4222-8222-222222222222"
const KR_GOAL_ID = "22222222-2222-4222-8222-222222222223"

type Row = Record<string, unknown>

function dayIso(offsetDays: number, endOfDay = false): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  if (endOfDay) d.setHours(23, 59, 59, 999)
  else d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

function taskRow(id: string, title: string, offset: number, extra: Row = {}): Row {
  return {
    id,
    title,
    description: title,
    completed: false,
    status: "scheduled",
    user_id: USER_ID,
    goal_id: GOAL_ID,
    start_date: dayIso(offset),
    end_date: dayIso(offset, true),
    daily_start_time: null,
    daily_end_time: null,
    is_anytime: true,
    duration_minutes: null,
    effort_minutes: null,
    impact_level: null,
    key_result_id: null,
    phase_id: null,
    color: null,
    tags: [],
    reschedule_count: 0,
    created_at: dayIso(-5),
    updated_at: dayIso(-1),
    ...extra,
  }
}

const TASK = {
  homeToday: "33333333-3333-4333-8333-333333333331",
  overdue: "33333333-3333-4333-8333-333333333332",
  future: "33333333-3333-4333-8333-333333333333",
  krDone1: "33333333-3333-4333-8333-333333333334",
  krDone2: "33333333-3333-4333-8333-333333333335",
  krOpen: "33333333-3333-4333-8333-333333333336",
}
const HABIT_ID = "66666666-6666-4666-8666-666666666661"

/** A fresh synthetic database per test. */
function seed(): Record<string, Row[]> {
  return {
    tasks: [
      taskRow(TASK.homeToday, "Review the synthetic weekly plan", 0),
      taskRow(TASK.overdue, "Send the synthetic overdue summary", -2),
      taskRow(TASK.future, "Book the synthetic dentist visit", 2, { goal_id: null }),
      taskRow(TASK.krDone1, "Write chapter one", -3, {
        goal_id: KR_GOAL_ID,
        completed: true,
        status: "completed",
      }),
      taskRow(TASK.krDone2, "Write chapter two", -1, {
        goal_id: KR_GOAL_ID,
        completed: true,
        status: "completed",
      }),
      taskRow(TASK.krOpen, "Write chapter three", 5, { goal_id: KR_GOAL_ID }),
    ],
    goals: [
      {
        id: GOAL_ID,
        title: "Keep a calm weekly planning routine",
        description: "Synthetic goal.",
        target_date: null,
        no_duration: true,
        status: "active",
        user_id: USER_ID,
        created_at: dayIso(-30),
        updated_at: dayIso(-1),
        metadata: { goal_type: "general", icon: "🗓️" },
        outcome_progress: 0,
        health_status: "on_track",
      },
      {
        id: KR_GOAL_ID,
        title: "Publish a short synthetic guide",
        description: "Synthetic goal with a measured outcome.",
        target_date: dayIso(40).slice(0, 10),
        no_duration: false,
        status: "active",
        user_id: USER_ID,
        created_at: dayIso(-30),
        updated_at: dayIso(-1),
        metadata: { goal_type: "general", icon: "📘" },
        outcome_progress: 25,
        health_status: "on_track",
        outcome_statement: "Readers can follow the guide end to end",
      },
    ],
    goal_key_results: [
      {
        id: "44444444-4444-4444-8444-444444444441",
        goal_id: KR_GOAL_ID,
        user_id: USER_ID,
        title: "Readers who finish the guide",
        metric_type: "number",
        baseline_value: 0,
        current_value: 5,
        target_value: 20,
        unit: "readers",
        weight: 1,
        status: "active",
        due_date: null,
        sort_order: 0,
        created_at: dayIso(-20),
        updated_at: dayIso(-1),
      },
    ],
    goal_stars: [],
    goal_members: [],
    kori_inbox_items: [],
    kori_habits: [
      {
        id: HABIT_ID,
        user_id: USER_ID,
        label: "Read ten synthetic pages",
        category: "reading",
        identity_statement: null,
        active: true,
        started_at: dayIso(-10),
        created_at: dayIso(-10),
      },
    ],
    kori_habit_checkins: [],
    kori_vocab_cards: Array.from({ length: 12 }, (_, i) => ({
      id: `55555555-5555-4555-8555-5555555555${String(i).padStart(2, "0")}`,
      user_id: USER_ID,
      category: "General",
      term: `단어${i + 1}`,
      meaning: `synthetic word ${i + 1}`,
      pronunciation: null,
      example: null,
      example_translation: null,
      difficulty_level: null,
      tags: [],
      mastery: 0,
      next_review: dayIso(-1),
      ease_factor: 2.5,
      interval_days: 0,
      repetitions: 0,
      lapses: 0,
      created_at: dayIso(-10),
      updated_at: dayIso(-1),
    })),
  }
}

/** Enough of PostgREST's filter grammar for the app's queries. */
function matches(row: Row, key: string, raw: string): boolean {
  const negate = raw.startsWith("not.")
  const expr = negate ? raw.slice(4) : raw
  const dot = expr.indexOf(".")
  const op = expr.slice(0, dot)
  const value = expr.slice(dot + 1)
  const cell = row[key]
  let ok: boolean
  switch (op) {
    case "eq":
      ok = String(cell) === value
      break
    case "neq":
      ok = String(cell) !== value
      break
    case "is":
      ok = value === "null" ? cell == null : String(cell) === value
      break
    case "in":
      ok = value
        .replace(/^\(|\)$/g, "")
        .split(",")
        .includes(String(cell))
      break
    case "lte":
      ok = cell != null && String(cell) <= value
      break
    case "lt":
      ok = cell != null && String(cell) < value
      break
    case "gte":
      ok = cell != null && String(cell) >= value
      break
    case "gt":
      ok = cell != null && String(cell) > value
      break
    default:
      ok = true // or=, ilike, fts…: not needed for these checks
  }
  return negate ? !ok : ok
}

const CONTROL = new Set([
  "select",
  "order",
  "limit",
  "offset",
  "columns",
  "on_conflict",
  "or",
  "and",
])

function filterRows(rows: Row[], params: URLSearchParams): Row[] {
  return rows.filter((row) =>
    [...params].every(([key, raw]) => CONTROL.has(key) || matches(row, key, raw)),
  )
}

/** Goals embed their live tasks and key results, as the real select does. */
function withEmbeds(db: Record<string, Row[]>, table: string, rows: Row[]): Row[] {
  if (table !== "goals") return rows
  return rows.map((g) => ({
    ...g,
    tasks: db.tasks.filter((t) => t.goal_id === g.id),
    goal_key_results: db.goal_key_results.filter((k) => k.goal_id === g.id),
    goal_stars: [],
  }))
}

async function installMocks(page: Page, db: Record<string, Row[]>) {
  await seedSyntheticSession(page, { name: "Test" })
  // seedSyntheticSession also marks onboarding done.
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message}`))
  page.on("console", (m) => {
    if (m.type() === "error") console.log(`[console.error] ${m.text().slice(0, 300)}`)
  })
  await page.addInitScript(() => {
    window.localStorage.setItem("theme", "light")
    // Hide the Next dev overlay on every page so it can't intercept clicks.
    const hide = () => {
      const el = document.createElement("style")
      el.textContent =
        "nextjs-portal { display: none !important; pointer-events: none !important; }"
      document.head.appendChild(el)
    }
    if (document.head) hide()
    else document.addEventListener("DOMContentLoaded", hide)
  })
  await page.route("**/*", (route) => {
    const host = new URL(route.request().url()).hostname
    if (host === "127.0.0.1" || host === "localhost") return route.continue()
    return route.abort()
  })
  await answerSupabaseAuth(page, { name: "Test" })
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: "{}" }),
  )
  await page.route("**/api/finance/**", (route) => {
    const data = financeFixture(new URL(route.request().url()))
    return data === undefined
      ? route.fulfill({ status: 404, contentType: "application/json", body: "{}" })
      : route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data }),
        })
  })
  await page.route("**/rest/v1/**", async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const parts = url.pathname.split("/")
    const table = parts.at(-1) ?? ""
    const method = request.method()
    const single = (request.headers()["accept"] ?? "").includes("vnd.pgrst.object")
    const json = (body: unknown, headers: Record<string, string> = {}) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        headers,
        body: JSON.stringify(body),
      })

    if (parts.at(-2) === "rpc") return json([])
    const rows = (db[table] ??= [])

    if (
      method === "HEAD" ||
      (method === "GET" &&
        url.searchParams.get("select") === "id" &&
        request.headers()["prefer"]?.includes("count"))
    ) {
      const n = filterRows(rows, url.searchParams).length
      return route.fulfill({
        status: 200,
        headers: {
          "content-range": n ? `0-${n - 1}/${n}` : `*/0`,
          "access-control-allow-origin": "*",
          "access-control-expose-headers": "content-range",
        },
        body: "",
      })
    }
    if (method === "GET") {
      let found = withEmbeds(db, table, filterRows(rows, url.searchParams))
      // Honor .range() pages, or a paged reader loops over the same rows.
      const offset = Number(url.searchParams.get("offset") ?? 0)
      const limit = url.searchParams.get("limit")
      found = found.slice(offset, limit == null ? undefined : offset + Number(limit))
      return json(single ? (found[0] ?? null) : found)
    }
    if (method === "POST") {
      const body = request.postDataJSON() as Row | Row[]
      const now = new Date().toISOString()
      const inserted = (Array.isArray(body) ? body : [body]).map((r) => ({
        id: randomUUID(),
        created_at: now,
        updated_at: now,
        // Column defaults the real table applies.
        ...(table === "kori_inbox_items"
          ? { status: "inbox", captured_at: now, pinned: false }
          : {}),
        ...r,
      }))
      rows.push(...inserted)
      const out = withEmbeds(db, table, inserted)
      return json(single ? out[0] : out)
    }
    if (method === "PATCH") {
      const patch = request.postDataJSON() as Row
      const hit = filterRows(rows, url.searchParams)
      for (const r of hit) Object.assign(r, patch, { updated_at: new Date().toISOString() })
      const out = withEmbeds(db, table, hit)
      return json(single ? (out[0] ?? null) : out)
    }
    if (method === "DELETE") {
      const hit = new Set(filterRows(rows, url.searchParams))
      db[table] = rows.filter((r) => !hit.has(r))
      return json([])
    }
    return json([])
  })
}

async function hideDevOverlay(page: Page) {
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" })
}

async function shot(page: Page, name: string) {
  mkdirSync(shotDir, { recursive: true })
  await hideDevOverlay(page)
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${shotDir}/${name}.png`, fullPage: true })
}

test.use({ screenshot: "off", trace: "off" })

const VIEWPORTS = [
  { name: "375", width: 375, height: 812, mobile: true, scale: 2 },
  // iPhone 15 Pro Max (430x932 CSS px, 3x).
  { name: "430", width: 430, height: 932, mobile: true, scale: 3 },
  { name: "1440", width: 1440, height: 900, mobile: false, scale: 1 },
] as const

for (const vp of VIEWPORTS) {
  test.describe(`daily simplify @${vp.name}px`, () => {
    test.skip(!enabled, "Set DAILY_SIMPLIFY=1 to run the daily-workflow check.")
    test.use({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      deviceScaleFactor: vp.scale,
    })
    test.setTimeout(300_000)

    let db: Record<string, Row[]>
    test.beforeEach(async ({ page }) => {
      db = seed()
      await installMocks(page, db)
    })

    const primaryNav = (page: Page) =>
      vp.mobile
        ? page.getByRole("navigation", { name: "Primary" }).last()
        : page.getByRole("navigation", { name: "Primary" }).first()

    test("screenshots: Home, Tasks, empty Tasks, Goals, Menu / sidebar", async ({ page }) => {
      await page.goto("/home")
      await expect(page.getByRole("heading", { name: "Today", exact: true }).first()).toBeVisible({
        timeout: 90_000,
      })
      await expect(page.getByText("Review the synthetic weekly plan").first()).toBeVisible()
      await shot(page, `${vp.name}-home`)

      await page.goto("/goals/tasks")
      await expect(page.getByLabel("New task title")).toBeVisible({ timeout: 90_000 })
      await shot(page, `${vp.name}-tasks`)

      await page.goto("/goals")
      await expect(page.getByText("Publish a short synthetic guide").first()).toBeVisible({
        timeout: 90_000,
      })
      await shot(page, `${vp.name}-goals`)

      if (vp.mobile) {
        await page.goto("/home")
        // Hengo V2: no More tab — the header's avatar opens the menu.
        await page.getByRole("button", { name: "Open menu" }).click()
        await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible()
        await shot(page, `${vp.name}-menu-sheet`)
        await page.keyboard.press("Escape")
      }

      db.tasks = []
      await page.goto("/goals/tasks")
      await expect(page.getByLabel("New task title")).toBeVisible({ timeout: 90_000 })
      await shot(page, `${vp.name}-tasks-empty`)
    })

    test("A: add a title-only task for today from Goals; reload; complete; Home agrees", async ({
      page,
    }) => {
      test.skip(shotsOnly)
      await page.goto("/home")
      // Exact: "Habits today" is a heading on Home too.
      await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible({
        timeout: 90_000,
      })
      // Hengo V2: Goals is the destination; Tasks is its second tab.
      const goalsLink = primaryNav(page).getByRole("link", { name: "Goals" })
      await expect(goalsLink).toHaveAttribute("href", "/goals")
      await goalsLink.click()
      await expect(page).toHaveURL(/\/goals$/)
      await expect(goalsLink).toHaveAttribute("aria-current", "page")
      await page
        .getByRole("navigation", { name: "Workspace sections" })
        .getByRole("link", { name: "Tasks" })
        .click()
      await expect(page).toHaveURL(/\/goals\/tasks$/)
      await expect(goalsLink).toHaveAttribute("aria-current", "page")

      const input = page.getByLabel("New task title")
      await input.fill("Synthetic title-only task")
      await input.press("Enter")
      await expect(page.getByRole("link", { name: "Synthetic title-only task" })).toBeVisible()
      const created = db.tasks.find((t) => t.title === "Synthetic title-only task")!
      expect(created).toMatchObject({ is_anytime: true, completed: false, goal_id: null })

      await page.reload()
      await expect(page.getByRole("link", { name: "Synthetic title-only task" })).toBeVisible({
        timeout: 90_000,
      })
      await page.getByRole("button", { name: 'Mark "Synthetic title-only task" complete' }).click()
      await expect.poll(() => created.status).toBe("completed")
      expect(created.completed).toBe(true)

      await primaryNav(page).getByRole("link", { name: "Home" }).click()
      await expect(page).toHaveURL(/\/home$/)
      await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible()
      // Home lists pending work only; the completed task isn't offered again.
      await expect(page.getByText("Review the synthetic weekly plan").first()).toBeVisible()
      await expect(
        page.getByRole("button", { name: 'Mark "Synthetic title-only task" complete' }),
      ).toHaveCount(0)
    })

    test("A2: completing a task on Home agrees with goal detail after reload", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/home")
      const toggle = page.getByRole("button", {
        name: 'Mark "Review the synthetic weekly plan" complete',
      })
      await expect(toggle).toBeVisible({ timeout: 90_000 })
      await toggle.click()
      const row = db.tasks.find((t) => t.id === TASK.homeToday)!
      await expect.poll(() => row.status).toBe("completed")
      expect(row.completed).toBe(true)

      await page.goto(`/goals/${GOAL_ID}`)
      await page.reload()
      await expect(page.getByText("Review the synthetic weekly plan").first()).toBeVisible({
        timeout: 90_000,
      })
      await shot(page, `${vp.name}-goal-detail-after-home-complete`)
      // Goal detail agrees: the task is listed under Recent progress, activity
      // is 1 of 2 (50%), and only the overdue task is still open.
      await expect(
        page.getByRole("heading", { name: "Recent progress" }).locator("xpath=.."),
      ).toContainText("Review the synthetic weekly plan")
      // The header labels the bar with the count ("Tasks (1/2)").
      await expect(page.getByRole("progressbar", { name: "Tasks (1/2)" })).toBeVisible()
      await expect(page.getByText("50%").first()).toBeVisible()
      await expect(page.getByRole("link", { name: "Tasks 1 open" })).toBeVisible()
    })

    test("A3: a task completed on Home by mistake comes back with Undo", async ({ page }) => {
      test.skip(shotsOnly)
      const row = db.tasks.find((t) => t.id === TASK.homeToday)!
      // An earlier status Undo has to bring back, not just "open". Home leaves
      // blocked tasks out (Hengo V2), so this uses one it lists; restoring
      // "blocked" with its reason is covered in hooks/useTodaysTasks.test.tsx.
      const earlier = { status: "in_progress" }
      Object.assign(row, earlier)
      await page.goto("/home")
      const complete = page.getByRole("button", {
        name: 'Mark "Review the synthetic weekly plan" complete',
      })
      await complete.click({ timeout: 90_000 })
      await expect(complete).toHaveCount(0)
      await expect.poll(() => row.status).toBe("completed")

      const undo = page.getByRole("button", { name: "Undo", exact: true })
      await expect(undo).toBeVisible()
      await shot(page, `${vp.name}-home-undo`)
      // 22px from its middle a tap still lands on it (44px in total).
      const reach = await undo.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
        return [-21, 21].every((dy) => document.elementFromPoint(x, y + dy) === el)
      })
      expect(reach, "Undo is 44px high for a finger").toBe(true)

      await undo.click()
      await expect(complete).toBeVisible()
      expect(row).toMatchObject({ ...earlier, completed: false })
    })

    test("A3b: Undo pressed on the goal's page shows there too", async ({ page }) => {
      test.skip(shotsOnly)
      const row = db.tasks.find((t) => t.id === TASK.homeToday)!
      const progress = (done: number) =>
        page.getByRole("progressbar", { name: `Tasks (${done}/2)` })
      // Open the goal's page first, so its tasks are already in memory.
      await page.goto(`/goals/${GOAL_ID}`)
      await expect(progress(0)).toBeVisible({ timeout: 90_000 })
      await primaryNav(page).getByRole("link", { name: "Home" }).click()
      await page
        .getByRole("button", { name: 'Mark "Review the synthetic weekly plan" complete' })
        .click({ timeout: 90_000 })
      await expect.poll(() => row.status).toBe("completed")

      // Home (Hengo V2) links a task to its sheet, which covers the goal's
      // header, so go the way a person would: the goal list, then the goal.
      await page.locator("main").getByRole("link", { name: "All goals" }).click()
      await page.locator(`main a[href="/goals/${GOAL_ID}"]`).first().click()
      await expect(progress(1)).toBeVisible()
      await page.getByRole("button", { name: "Undo", exact: true }).click()
      await expect(progress(0)).toBeVisible()
      expect(row.completed).toBe(false)
    })

    test("A4: Delete asks first, and the page works afterwards", async ({ page }) => {
      test.skip(shotsOnly)
      const title = "Review the synthetic weekly plan"
      const inDatabase = () => db.tasks.some((t) => t.id === TASK.homeToday)
      const question = page.getByRole("alertdialog", { name: "Delete task" })
      const askToDelete = async () => {
        await page.getByRole("button", { name: `Actions for "${title}"` }).click()
        await page.getByRole("menuitem", { name: "Delete" }).click()
        await expect(question).toContainText(title)
      }
      await page.goto("/goals/tasks")
      await expect(page.getByRole("link", { name: title })).toBeVisible({ timeout: 90_000 })

      await askToDelete()
      await shot(page, `${vp.name}-tasks-delete-question`)
      await question.getByRole("button", { name: "Cancel" }).click()
      await expect(question).toHaveCount(0)
      expect(inDatabase()).toBe(true)

      await askToDelete()
      await question.getByRole("button", { name: "Delete" }).click()
      await expect(page.getByRole("link", { name: title })).toHaveCount(0)
      expect(inDatabase()).toBe(false)
      await page.getByRole("link", { name: "Upcoming tasks" }).click()
      await expect(page).toHaveURL(/\/goals\/calendar/)
    })

    test("A5: check a habit in from Home, and undo it", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/home")
      const checkIn = page.getByRole("button", {
        name: "Check in Read ten synthetic pages for today",
      })
      await checkIn.click({ timeout: 90_000 })
      await expect.poll(() => db.kori_habit_checkins.length).toBe(1)
      expect(db.kori_habit_checkins[0]).toMatchObject({ habit_id: HABIT_ID, completed: true })

      await page.getByRole("button", { name: /^Undo today's check-in/ }).click()
      await expect(checkIn).toBeVisible()
      await expect.poll(() => db.kori_habit_checkins.length).toBe(0)
    })

    test("A5b: a habit whose check-ins can't be loaded isn't shown as not done", async ({
      page,
    }) => {
      test.skip(shotsOnly)
      const checkins = "**/rest/v1/kori_habit_checkins?**"
      await page.route(checkins, (route) =>
        route.fulfill({ status: 500, json: { message: "Synthetic failure" } }),
      )
      await page.goto("/home")
      const retry = page.getByRole("button", { name: "Try again to load Read ten synthetic pages" })
      await expect(retry).toBeVisible({ timeout: 90_000 })
      await shot(page, `${vp.name}-home-habit-unknown`)
      const checkIn = page.getByRole("button", { name: /^Check in Read ten/ })
      await expect(checkIn).toHaveCount(0)

      await page.unroute(checkins)
      await retry.click()
      await expect(checkIn).toBeVisible()
    })

    test("B0: write something down in the Inbox", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/inbox")
      const field = page.getByRole("textbox", { name: "Add to your inbox" })
      await field.fill("Synthetic thought for later", { timeout: 90_000 })
      await field.press("Enter")
      await expect(
        page.getByRole("listitem").getByText("Synthetic thought for later"),
      ).toBeVisible()
      await expect(field).toHaveValue("")
      await expect(field).toBeFocused()
      expect(db.kori_inbox_items).toHaveLength(1)
      expect(db.kori_inbox_items[0]).toMatchObject({ item_type: "idea", title: null })
      await shot(page, `${vp.name}-inbox-added`)
    })

    test("B: convert an undated Inbox item, see it once in Tasks", async ({ page }) => {
      test.skip(shotsOnly)
      // The item is seeded as one saved earlier would be.
      const now = new Date().toISOString()
      db.kori_inbox_items.push({
        id: randomUUID(),
        user_id: USER_ID,
        title: null,
        content: "Synthetic captured follow-up",
        item_type: "task",
        tags: [],
        captured_at: now,
        event_at: null,
        goal_id: null,
        status: "inbox",
        source: "manual",
        pinned: false,
        converted_to_type: null,
        converted_to_id: null,
        created_at: now,
        updated_at: now,
      })
      await page.goto("/home")

      // Goals → Tasks → Inbox (client-side navigation, no reload). The Inbox
      // has no tab of its own: it is a button beside "Upcoming tasks".
      await primaryNav(page).getByRole("link", { name: "Goals" }).click()
      await page
        .getByRole("navigation", { name: "Workspace sections" })
        .getByRole("link", { name: "Tasks" })
        .click()
      await page.locator("main").getByRole("link", { name: "Inbox", exact: true }).click()
      await expect(page).toHaveURL(/\/inbox$/)
      // The Tasks tab stays lit on the Inbox.
      await expect(
        page
          .getByRole("navigation", { name: "Workspace sections" })
          .getByRole("link", { name: "Tasks" }),
      ).toHaveAttribute("aria-current", "page")
      await expect(page.getByText("Synthetic captured follow-up").first()).toBeVisible({
        timeout: 90_000,
      })
      await page.getByRole("button", { name: "Convert" }).first().click()
      await page.getByRole("menuitem", { name: "Convert to task (today)" }).click()
      await expect.poll(() => db.kori_inbox_items[0].status).toBe("processed")
      const converted = db.tasks.filter((t) => t.title === "Synthetic captured follow-up")
      expect(converted).toHaveLength(1)
      expect(db.kori_inbox_items[0]).toMatchObject({
        converted_to_type: "task",
        converted_to_id: converted[0].id,
      })

      // Back to Tasks without a reload: the new task is there immediately, once.
      await page
        .getByRole("navigation", { name: "Workspace sections" })
        .getByRole("link", { name: "Tasks" })
        .click()
      await expect(page.getByRole("link", { name: "Synthetic captured follow-up" })).toHaveCount(
        1,
        {
          timeout: 10_000,
        },
      )
      await shot(page, `${vp.name}-tasks-after-convert`)
    })

    test("C: overdue on Tasks; future task without a goal via Upcoming tasks", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/goals/tasks")
      await expect(page.getByText("Overdue").first()).toBeVisible({ timeout: 90_000 })
      await expect(
        page.getByRole("link", { name: "Send the synthetic overdue summary" }),
      ).toBeVisible()

      const upcoming = page.getByRole("link", { name: "Upcoming tasks" })
      await expect(upcoming).toBeVisible()
      await upcoming.click()
      await expect(page).toHaveURL(/\/goals\/calendar\?view=month/)
      await expect(page.getByRole("button", { name: "month", pressed: true })).toBeVisible({
        timeout: 90_000,
      })
      if (vp.mobile) {
        // Phones show dots in month cells; tapping the day lists its tasks.
        const future = new Date()
        future.setDate(future.getDate() + 2)
        const label = future.toLocaleDateString("en-US", { month: "long", day: "numeric" })
        await page.getByRole("button", { name: label, exact: true }).click()
      }
      await expect(
        page.getByText("Book the synthetic dentist visit").filter({ visible: true }).first(),
      ).toBeVisible({ timeout: 90_000 })
      await shot(page, `${vp.name}-calendar-upcoming`)
    })

    test("D: a goal with completed tasks and a key result labels both values", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/goals")
      await expect(page.getByText("Publish a short synthetic guide").first()).toBeVisible({
        timeout: 90_000,
      })
      // 5 of 20 readers = 25% outcome; 2 of 3 tasks done — never shown as "67%".
      await expect(page.getByText("Outcome 25%").filter({ visible: true }).first()).toBeVisible()
      await expect(page.getByText("2/3 tasks")).toBeVisible()
      await expect(page.getByText("67%")).toHaveCount(0)

      await page.goto(`/goals/${KR_GOAL_ID}`)
      await expect(page.getByText(/Outcome/).first()).toBeVisible({ timeout: 90_000 })
      await shot(page, `${vp.name}-goal-detail-outcome`)
      // Completion stays explicit: finishing tasks didn't complete the goal.
      expect(db.goals.find((g) => g.id === KR_GOAL_ID)!.status).toBe("active")
    })

    test("E: today's practice, Finance and Settings from the menu", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/home")
      // Twelve words are due. Home offers one sitting of ten, and says the
      // other two can wait — it never shows the backlog as the task.
      const learning = page.locator("main").getByRole("region", { name: "Learning" })
      await expect(learning.getByText(/^10 words/)).toBeVisible({ timeout: 90_000 })
      await expect(learning.getByText(/2 more words are due and can wait/)).toBeVisible()
      await expect(page.getByText(/12 due/)).toHaveCount(0)
      const start = learning.getByRole("link", { name: "Start practice" })
      await expect(start).toHaveAttribute("href", "/learn")

      // The review session keeps its own address.
      await page.goto("/vocab?review=session")
      await expect(page.getByText("단어1").first()).toBeVisible({ timeout: 90_000 })
      await shot(page, `${vp.name}-flashcard-review`)

      // Finance is no longer a primary destination, but stays one step away:
      // the header's menu on phones, the account menu on desktop. (The review
      // session is full-screen and covers the header, so leave it first.)
      await page.goto("/home")
      await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible({
        timeout: 90_000,
      })
      await expect(primaryNav(page).getByRole("link", { name: "Finance" })).toHaveCount(0)
      if (vp.mobile) {
        await page.getByRole("button", { name: "Open menu" }).click()
        await page
          .getByRole("dialog", { name: "Menu" })
          .getByRole("link", { name: "Finance" })
          .click()
      } else {
        await page.getByRole("button", { name: "Account menu" }).click()
        await page.getByRole("menuitem", { name: "Finance" }).click()
      }
      await expect(page).toHaveURL(/\/finance$/)

      await page.goto("/home")
      await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible({
        timeout: 90_000,
      })
      if (vp.mobile) {
        await page.getByRole("button", { name: "Open menu" }).click()
        await page
          .getByRole("dialog", { name: "Menu" })
          .getByRole("link", { name: "Settings" })
          .click()
      } else {
        await primaryNav(page).getByRole("link", { name: "Settings" }).click()
      }
      await expect(page).toHaveURL(/\/settings$/)
    })

    test("E2: old bookmarks still resolve", async ({ page }) => {
      test.skip(shotsOnly)
      test.setTimeout(400_000)
      // Old bookmarks still resolve to a page, not a 404.
      for (const [path, title] of [
        ["/goals", "Goals"],
        ["/goals/overview", "Overview"],
        ["/goals/calendar", "Calendar"],
        ["/learn", "Today"],
        ["/growth/habits", "Habits"],
        ["/growth/journal", "Reflect"],
        ["/ask-hengo/memories", "Memories"],
        ["/chat", "General chat"],
      ] as const) {
        const res = await page.goto(path)
        expect(res?.status(), path).toBeLessThan(400)
        if (path !== "/chat") {
          await expect(
            page.getByRole("heading", { level: 1, name: title }).first(),
            path,
          ).toBeVisible({
            timeout: 90_000,
          })
        }
      }
    })

    test("F: empty task list has one useful action and no disabled bulk actions", async ({
      page,
    }) => {
      test.skip(shotsOnly)
      db.tasks = []
      await page.goto("/goals/tasks")
      await expect(page.getByLabel("New task title")).toBeVisible({ timeout: 90_000 })
      await expect(page.getByText("All clear")).toBeVisible()
      await expect(page.getByRole("button", { name: "Mark all complete" })).toHaveCount(0)
      await expect(page.getByRole("button", { name: /Filter goals/ })).toHaveCount(0)
      await expect(page.getByRole("link", { name: "New goal" })).toHaveCount(0)
    })

    test("F2: a saved filter hiding every task stays visible and can be cleared", async ({
      page,
    }) => {
      test.skip(shotsOnly)
      db.tasks = [taskRow(TASK.homeToday, "Review the synthetic weekly plan", 0)]
      await page.addInitScript(
        (key) => window.localStorage.setItem(key, "[]"),
        `dg_todays_tasks_selected_goals_v1:${USER_ID}`,
      )
      await page.goto("/goals/tasks")
      await expect(page.getByText(/1 task is hidden by your goal filter/)).toBeVisible({
        timeout: 90_000,
      })
      await expect(page.getByRole("button", { name: "Filter goals (on)" })).toBeVisible()
      await shot(page, `${vp.name}-tasks-filtered`)
      await page.getByRole("button", { name: "Show all goals" }).click()
      await expect(
        page.getByRole("link", { name: "Review the synthetic weekly plan" }),
      ).toBeVisible()
    })

    test("keyboard: nav names, visible focus, active state", async ({ page }) => {
      test.skip(shotsOnly)
      await page.goto("/goals/tasks")
      await expect(page.getByLabel("New task title")).toBeVisible({ timeout: 90_000 })
      const nav = primaryNav(page)
      const names = await nav
        .getByRole("link")
        .evaluateAll((els) =>
          els.map((el) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim()),
        )
      expect(names.every((n) => n.length > 0)).toBe(true)
      await expect(nav.getByRole("link", { name: "Goals" })).toHaveAttribute("aria-current", "page")
      // Tab until a nav link has focus, then check the focus ring is drawn.
      let focusedInNav = false
      for (let i = 0; i < 40 && !focusedInNav; i++) {
        await page.keyboard.press("Tab")
        focusedInNav = await page.evaluate(() => {
          const el = document.activeElement
          return !!el && !!el.closest('nav[aria-label="Primary"]')
        })
      }
      expect(focusedInNav).toBe(true)
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        const s = getComputedStyle(el)
        return { outline: s.outlineStyle, shadow: s.boxShadow }
      })
      expect(ring.outline !== "none" || ring.shadow !== "none").toBe(true)
      await shot(page, `${vp.name}-keyboard-focus`)
    })

    // Not a check: a window to look around in, signed in as the synthetic
    // test account, over the same in-memory rows the scenarios use. Nothing
    // leaves this machine and nothing is saved when the window closes. Stay in
    // the one tab — the stand-in data is attached to it. Close the window to
    // end the test.
    //
    //   DAILY_SIMPLIFY=1 DAILY_SIMPLIFY_EXPLORE=1 \
    //     npx playwright test daily-simplify -g explore --headed --workers=1
    test("explore: a signed-in window on the synthetic test account", async ({ page }) => {
      test.skip(!explore || vp.mobile, "Set DAILY_SIMPLIFY_EXPLORE=1 to open the window.")
      test.setTimeout(0)
      await page.goto("/home")
      await page.waitForEvent("close", { timeout: 0 })
    })

    test("scrolled to the end, the last item clears the bottom bar", async ({ page }) => {
      test.skip(shotsOnly || !vp.mobile)
      for (const [path, last] of [
        // Home ends with This week's last figure.
        ["/home", page.locator("main").getByText("Goals moved")],
        ["/goals/tasks", page.getByRole("button", { name: /^Mark ".*" complete$/ }).last()],
        ["/goals", page.getByRole("button", { name: /^Actions for / }).last()],
      ] as const) {
        await page.goto(path)
        await expect(last).toBeVisible({ timeout: 90_000 })
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        await page.waitForTimeout(400)
        const nav = await page.getByRole("navigation", { name: "Primary" }).last().boundingBox()
        const box = (await last.boundingBox())!
        expect(
          box.y + box.height,
          `${path}: last item ends above the bottom bar`,
        ).toBeLessThanOrEqual(nav!.y)
        // Nothing else is drawn over its centre (the tap lands on it).
        const hit = await last.evaluate((el) => {
          const r = el.getBoundingClientRect()
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          return !!top && (el === top || el.contains(top))
        })
        expect(hit, `${path}: last item is tappable`).toBe(true)
        await hideDevOverlay(page)
        await page.screenshot({ path: `${shotDir}/${vp.name}-${path.replace(/\//g, "_")}-end.png` })
      }
    })
  })
}
