# HANDOFF

## Snapshot

- **Updated:** 2026-12-26.
- **Hengo V2 — branch `refactor/hengo-v2-simplification`, PR #201 open, not merged.** Four findings from the automatic review on the PR were fixed in a follow-up commit (fixed Sunday–Saturday week for reflections, creation-date fallback on the goal page, Home task links open the goal's Tasks page, reopened tasks count as open work). The app's everyday face is now a personal growth dashboard. Full record in `docs/hengo-v2/` (start with `implementation-summary.md`; test results in `regression-test-report.md`).
  - **Navigation:** four destinations — Home · Goals · Learn · Insights — plus Settings. Finance, Memory, My Apps and the assistant moved to the account menu (`secondaryNavItems`); phones have four tabs and the header avatar opens the menu. No route, table, API or MCP tool was deleted; nav ids are unchanged.
  - **Home:** four sections — Current focus, Today (at most three tasks), Learning (one capped sitting), This week.
  - **Goals:** one source of truth for status, `summarizeGoalStatus` in `lib/goal-status.ts`: lifecycle, task progress and deadline are three separate facts, and a goal is never completed automatically. Rules in `docs/hengo-v2/goal-progress-rules.md`.
  - **Insights** (`/insights`): the week's numbers and a three-question weekly reflection, saved as a journal entry tagged `weekly-reflection`. The old Growth tabs sit beside it.
  - **MCP 0.3.0:** `list_goals` / `get_goal` report the derived status instead of the never-written `goals.health_status` (the cause of every goal reading `not_started`); weekly progress uses the exact Seoul-day window; the six withdrawn project-note tools answer "disabled" instead of "not found". Additive, optional fields only. Inventory in `docs/hengo-v2/mcp-tool-inventory.md`.
  - **No database change.** No migration, no SQL run, no production data read or written.
- **Checks (2026-12-26):** unit suite 3,049 passed; type-check and lint clean; production build passed; daily-workflow browser tests 35 passed; layout sweep clean at seven widths, light and dark. Default Playwright suite: 15 tests still fail, all in screens this branch did not touch (interview, work-Korean, phrasebook) — details in the regression report.
- **Browser tests can sign in again.** The session moved to a cookie checked on the server on 2026-12-10, which broke every signed-in spec. `playwright.config.ts` now starts `tests/e2e/stub-supabase-auth.mjs` (a local stand-in that accepts only the synthetic user id) and a dev server bound to `127.0.0.1` with the Finance, Vault and AI settings blanked. Specs call `seedSessionCookie` from `tests/e2e/synthetic-session.ts`.
- **`main` at `b092da16`** (#197). The earlier screen-merge PRs (#182 Learning, Growth) are described in `HANDOFF_HISTORY.md`.
- **Owner's untracked files, left alone:** `second-brain/.gitignore`, `second-brain/.obsidian/graph.json`.

## Current focus

1. **Owner merges PR #201** (merging deploys to production; agents don't merge). Nothing is deployed yet.
2. **Before release** (`docs/hengo-v2/release-checklist.md`):
   - Run the five read-only aggregate checks in `docs/hengo-v2/data-integrity-report.md` against production — pending, needs the owner's approval for that run.
   - Reconnect the MCP client after deploy so it picks up the 0.3.0 tool list; `list_knowledge_projects` was not verified against the deployed server.
   - Check on a real iPhone; everything so far is Chrome emulation.
3. **Open items from V2:**
   - 15 stale browser tests (interview, work-Korean) — update or retire them.
   - The assistant browser tests skip while AI is off and were not run with AI on.
   - Insights' five tabs wrap to two rows at 390 px.
   - `apps/web/AGENTS.md` still says the session lives in localStorage and the route guard is client-only; both are out of date since 2026-12-10.
   - `components/home/ActiveGoalsCard.tsx` is no longer rendered; not deleted.
   - Task completions are dated by `updated_at` (there is no `completed_at`), so editing a finished task moves it into the current week, and in a shared goal other members' completions count.
   - `app/(main)/goals/page.tsx` lost its `"use client"` line once during the session for an unknown reason; it was restored.
4. **Carried over (owner decisions):** `OPENAI_API_KEY` missing from the Vercel `h-space` project; database migrations one at a time (SEC-RPC-1 first, needs Orbit's OK); the 14-row test-account cleanup; one Finance source of truth; H-Vault independent security review and restore drill; Auth V2 decisions.

## Notes for the next session

- **Calm UI conventions:** labels `text-xs font-medium text-muted-foreground`; surfaces `app-surface` or `border-border bg-card`; one accent (`primary`); no glows, gradients or looping animation. Section links on Home are muted (`HOME_LINK`).
- **Goal status:** never compute progress or health outside `lib/goal-status.ts`.
- **Hiding a feature** means removing it from a nav layer in `lib/navigation.ts`, never deleting its route or data.
- **Builds on this machine** need `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
- **Browser tests:** system Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`, `--workers=1`. Only one `next dev` can run in `apps/web` at a time. Opt-in specs: `DAILY_SIMPLIFY=1` (daily workflow; add `DAILY_SIMPLIFY_EXPLORE=1 -g explore --headed` for a signed-in window on the synthetic account) and `UI_SWEEP=1` (`UI_SWEEP_ROUTES`, `UI_SWEEP_WIDTHS`, `UI_SWEEP_LABEL`, `UI_SWEEP_DARK=1`).
- **Never bind a test server to all interfaces.** The stand-in accepts an unsigned token, so the dev server must stay on `127.0.0.1` with server secrets blanked.
- **Stopping a background `next dev`:** a task stop can leave the node server holding the port. Kill it by port.
- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server: read-only SQL only, and only with the owner's approval for that run.
