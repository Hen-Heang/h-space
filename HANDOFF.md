# HANDOFF

## Snapshot

- **Updated:** 2026-12-07.
- **`main` at `418f868`** (#158 browser-voice fallback and register e2e; #157 Korean ChatGPT practice). The owner's checkout is on `fix/register-mobile-buttons` (`94959f3`).
- **The owner's checkout** keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **Branch `feat/simplify-daily-nav` (worktree `E:Fullstackh-space-simplify`), uncommitted, awaiting owner review.** Fewer decisions on phone and desktop. Frontend only: no API, schema, RLS, flag or Finance change.
  - **Navigation:** sidebar = Overview · Planner · Finance · Learning + Settings; mobile = Home · Plan · Finance · Learn · More (More leads with Settings, then the full list). Memory, Growth, My Apps and the assistant keep every route (Quick Switcher, More list). Top-bar "Ask Hengo" button removed.
  - **Planner** lands on `/goals/tasks`; tabs Tasks · Goals · Inbox. "Upcoming tasks" links to `/goals/calendar?view=month` (Calendar honours `?view=` for that visit only).
  - **Learning** lands on `/vocab`; Vocabulary is the first tab; `/learn` stays.
  - **Home:** greeting + Quick capture → Today → Goals → Finance and "Review flashcards" (due count only when known and positive). Habits, Korean practice widget and Shortcuts removed from Home (habits stay on `/growth`).
  - **B1:** completing a task (Home/Tasks, single and Mark all, and undo) writes `status` + `completed` via `taskCompletionPatch` and refreshes goals. **B2:** Inbox → task conversion invalidates tasks, calendar and goal queries.
  - **Goals:** "Outcome N%" (key results) labelled separately from "X/Y tasks"; goal menus are named "Actions for …". A goal filter hiding every task keeps the filter and offers "Show all goals".
  - **Tests:** new `hooks/useTodaysTasks.test.tsx`, `hooks/useInbox.test.tsx` (fail on `main`, pass here); opt-in browser check `tests/e2e/daily-simplify.e2e.ts` (`DAILY_SIMPLIFY=1`), 22/22 at 375 and 1440; `ask-hengo-entry.e2e.ts` rewritten for the new entry points, 7/7.
  - **Checks:** vitest 248 files / 2,685 tests; `tsc` clean; ESLint 0 errors (6 old warnings); `next build` passes (168 pages, needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` locally).
  - **Screenshots:** `apps/web/test-results/daily-simplify/{before,after}/` in the worktree (git-ignored).

## Current focus

1. **Owner review of `feat/simplify-daily-nav`**, then commit/PR (owner's call).
2. **Carried over from 2026-12-03:**
   - Merge second-brain#10; run the ChatGPT-practice acceptance test on a preview with `AI_FEATURES_ENABLED` unset.
   - AI buttons still show while API AI is off (scope cleanup S1).
   - MCP for ChatGPT comes after MCP containment (R1–R3).
   - H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`); Auth V2 owner decisions; SEC-RPC-1 live apply after an Orbit caller check.

## Notes for the next session

- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - `daily-simplify.e2e.ts` has a stateful PostgREST mock (filters, `offset`/`limit`, HEAD counts with `access-control-expose-headers`) — reuse it for workflow checks.
- Next's dev overlay (`nextjs-portal`) can intercept clicks; the daily-simplify spec hides it in an init script.
- On phones the Calendar month view shows dots; tap a day to list its tasks.
- A leftover `E:Fullstackh-space-before` folder (temp worktree, already unregistered) can be deleted.
