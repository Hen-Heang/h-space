# HANDOFF

## Snapshot

- **Updated:** 2026-12-26.
- **Hengo V2 — branch `refactor/hengo-v2-simplification`, merged into `main` on 2026-12-26 (#201).** Four findings from the automatic review on the PR were fixed in a follow-up commit (fixed Sunday–Saturday week for reflections, creation-date fallback on the goal page, Home task links open the goal's Tasks page, reopened tasks count as open work). The app's everyday face is now a personal growth dashboard. Full record in `docs/hengo-v2/` (start with `implementation-summary.md`; test results in `regression-test-report.md`).
  - **Navigation:** four destinations — Home · Goals · Learn · Insights — plus Settings. Finance, Memory, My Apps and the assistant moved to the account menu (`secondaryNavItems`); phones have four tabs and the header avatar opens the menu. No route, table, API or MCP tool was deleted; nav ids are unchanged.
  - **Home:** four sections — Current focus, Today (at most three tasks), Learning (one capped sitting), This week.
  - **Goals:** one source of truth for status, `summarizeGoalStatus` in `lib/goal-status.ts`: lifecycle, task progress and deadline are three separate facts, and a goal is never completed automatically. Rules in `docs/hengo-v2/goal-progress-rules.md`.
  - **Insights** (`/insights`): the week's numbers and a three-question weekly reflection, saved as a journal entry tagged `weekly-reflection`. The old Growth tabs sit beside it.
  - **MCP 0.3.0:** `list_goals` / `get_goal` report the derived status instead of the never-written `goals.health_status` (the cause of every goal reading `not_started`); weekly progress uses the exact Seoul-day window; the six withdrawn project-note tools answer "disabled" instead of "not found". Additive, optional fields only. Inventory in `docs/hengo-v2/mcp-tool-inventory.md`.
  - **No database change.** No migration, no SQL run, no production data read or written.
- **Checks (2026-12-26):** unit suite 3,049 passed; type-check and lint clean; production build passed; daily-workflow browser tests 35 passed; layout sweep clean at seven widths, light and dark. Default Playwright suite: 15 tests still fail, all in screens this branch did not touch (interview, work-Korean, phrasebook) — details in the regression report.
- **Browser tests can sign in again.** The session moved to a cookie checked on the server on 2026-12-10, which broke every signed-in spec. `playwright.config.ts` now starts `tests/e2e/stub-supabase-auth.mjs` (a local stand-in that accepts only the synthetic user id) and a dev server bound to `127.0.0.1` with the Finance, Vault and AI settings blanked. Specs call `seedSessionCookie` from `tests/e2e/synthetic-session.ts`.
- **Bug fixes from an app review (branch `fix/app-review-bugs`, PR #198; `main` with Hengo V2 was merged into it on 2026-12-26):** the owner asked for five fixes with tests, then approved the commit and a pull request. The new tests were also run against the old code: the ones that cover a bug fail there.
  1. **Settings:** changing the name erased country, years of experience and learning goal. `userApi.updateDisplayName` now sends only the name (`updateProfile` is gone). After a failed load the page shows an error instead of an empty form that saves defaults.
  2. **Failed loads:** Goals, a goal's page, Goals overview, and the Morning and Weekly reviews show "Couldn't load … Try again" instead of "No goals yet", "may have been deleted" or zeros (`components/ui/load-error.tsx`, `loadFailed` in the hooks, `isNotFoundError`).
  3. **New day:** an app left open overnight shows the new date and loads its data again (`lib/app-day.ts`, `useAppDay`, `NewDayRefresh`). Finance moves on to the new month the same way. It waits until nobody has tapped or typed for 5 minutes, and it leaves a study plan with a running timer alone.
  4. **Recovery:** the lock now fails closed. When the privacy settings can't be loaded, every Recovery page stays behind the PIN or a "Try again" screen, the Urge page included. Plan and Urge no longer load forever without a recovery plan.
  5. **Offline screen:** `public/sw.js` shows `public/offline.html` when a page can't be reached. In production the worker is now registered for every signed-in user, not only with notifications on. It stores nothing else.
- **Daily-use fixes (branch `fix/app-review-daily-use`, PR #200, which contains #198; `main` with Hengo V2 was merged into it on 2026-12-26):** the owner asked for the next four findings of the app review, with tests. The new tests were also run against the old code: the ones that cover a change fail there.
  1. **Undo on Home:** completing a task in Today shows "Task completed" with **Undo** for 8 seconds, also after moving to another page. Undo brings back the earlier status, such as "blocked" with its reason (`completeWithUndo` in `hooks/useTodaysTasks.ts`). Goal pages, the calendar and the timeline keep their own copy of the tasks, so both steps refresh them.
  2. **Delete asks first:** tasks (Planner, a goal's Tasks and Plan tabs, the task sheet) and routines open the question that goals already had (`DeleteConfirmDialog`, `DeleteTaskDialog`).
  3. **Habits on Home:** today's check-ins sit inside Home's Today section, under the tasks (`TodayHabitCheckins`, up to five, then a link to the rest), so Home keeps the four sections of Hengo V2. A habit whose check-ins can't be loaded shows "Try again" instead of an empty circle, here and under Growth.
  4. **Inbox:** the page has a field to add an item (`InboxComposer`). Enter adds, Shift+Enter starts a new line, and the Enter that finishes a Korean syllable doesn't add. Text that isn't added yet stays in memory per user (`hooks/useInboxDraft.ts`), so a failed save or a look at another page doesn't lose it.
  5. **The installed app opens on Home:** `start_url` is `/home`, and the manifest's `id` is `/`, so installed copies stay the same app. An iPhone keeps the start page it was installed with, so `proxy.ts` also sends a signed-in visitor from `/` to Home.
- **`main` at `17bed14a`** (#201, Hengo V2). The earlier screen-merge PRs (#182 Learning, Growth) are described in `HANDOFF_HISTORY.md`.
- **Owner's untracked files, left alone:** `second-brain/.gitignore`, `second-brain/.obsidian/graph.json`.

## Current focus

1. **Merge #200 (`fix/app-review-daily-use`) with "Merge pull request", not "Squash".** It contains #198 (`fix/app-review-bugs`), which GitHub then marks as merged too; #198 can also be merged first on its own. Both had `main` with Hengo V2 merged in on 2026-12-26. #199 (the MCP sign-in hook file) doesn't depend on them. Merging deploys to production; agents don't merge.
2. **After it is deployed, check on a real iPhone:** the installed app opens on Home, the offline screen (airplane mode, then tap a tab), the new day after a night, and that notifications still arrive.
3. **Hengo V2 follow-ups, now that it is merged** (`docs/hengo-v2/release-checklist.md`):
   - Run the five read-only aggregate checks in `docs/hengo-v2/data-integrity-report.md` against production — pending, needs the owner's approval for that run.
   - Reconnect the MCP client after deploy so it picks up the 0.3.0 tool list; `list_knowledge_projects` was not verified against the deployed server.
   - Check on a real iPhone; everything so far is Chrome emulation.
4. **Open items from V2:**
   - 15 stale browser tests (interview, work-Korean) — update or retire them.
   - The assistant browser tests skip while AI is off and were not run with AI on.
   - Insights' five tabs wrap to two rows at 390 px.
   - `apps/web/AGENTS.md` still says the session lives in localStorage and the route guard is client-only; both are out of date since 2026-12-10.
   - `components/home/ActiveGoalsCard.tsx` is no longer rendered; not deleted.
   - Task completions are dated by `updated_at` (there is no `completed_at`), so editing a finished task moves it into the current week, and in a shared goal other members' completions count.
   - `app/(main)/goals/page.tsx` lost its `"use client"` line once during the session for an unknown reason; it was restored.
5. **Owner decision:** when the privacy settings can't be loaded, all of Recovery stays closed, the Urge page included. Should the Urge page stay reachable then?
6. **App-review findings that aren't fixed yet:**
   - The search hint shows "⌘K" on Windows.
   - These still act at once, without a question: a saved template in Finance (the X on its chip), "Stop tracking" on a goal's learning metric, own tasks in the exam plan (hidden while AI is off), and removing a member from a shared goal.
   - The task field on the Tasks page doesn't check for a Korean syllable that is still open when Enter is pressed. `InboxComposer` shows how.
   - Contrast in the light theme is just under the 4.5:1 that small text needs: red text on the light red tint ("Overdue", the Delete button) has 4.31:1, and green success messages have 4.25:1.
   - Polish: landing and login still promise AI and notes; cut-off day labels on the Progress chart; fields without labels on the new goal and new phrase forms; a dark status bar over the light app when the phone is in dark mode; titles in the Inbox list skip a heading level.
7. **Carried over (owner decisions):** `OPENAI_API_KEY` missing from the Vercel `h-space` project; database migrations one at a time (SEC-RPC-1 first, needs Orbit's OK); the 14-row test-account cleanup; one Finance source of truth; H-Vault independent security review and restore drill; Auth V2 decisions.

## Notes for the next session

- **Calm UI conventions:** labels `text-xs font-medium text-muted-foreground`; surfaces `app-surface` or `border-border bg-card`; one accent (`primary`); no glows, gradients or looping animation. Section links on Home are muted (`HOME_LINK`).
- **Goal status:** never compute progress or health outside `lib/goal-status.ts`.
- **Hiding a feature** means removing it from a nav layer in `lib/navigation.ts`, never deleting its route or data.
- **Builds on this machine** need `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
- **Browser tests:** system Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`, `--workers=1`. Only one `next dev` can run in `apps/web` at a time. Opt-in specs: `DAILY_SIMPLIFY=1` (daily workflow; add `DAILY_SIMPLIFY_EXPLORE=1 -g explore --headed` for a signed-in window on the synthetic account) and `UI_SWEEP=1` (`UI_SWEEP_ROUTES`, `UI_SWEEP_WIDTHS`, `UI_SWEEP_LABEL`, `UI_SWEEP_DARK=1`).
- **Never bind a test server to all interfaces.** The stand-in accepts an unsigned token, so the dev server must stay on `127.0.0.1` with server secrets blanked.
- **Stopping a background `next dev`:** a task stop can leave the node server holding the port. Kill it by port.
- **Full `pnpm test`** can hit random 5-second timeouts under load. Run a failed file on its own before looking for a bug.
- **Changing `public/offline.html`:** raise the number in `OFFLINE_CACHE` in `public/sw.js`, or installed apps keep the old page. The page must stay self-contained.
- **Playwright against `next start`:** open at most six pages at once. With twelve, script files stop arriving and every page stays blank, which looks like an app bug.
- **WebKit (Safari's engine) on `http://127.0.0.1`** loads no scripts, because the CSP has `upgrade-insecure-requests`. Put a small proxy in front that removes only that rule.
- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server: read-only SQL only, and only with the owner's approval for that run.
