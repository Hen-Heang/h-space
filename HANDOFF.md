# HANDOFF

## Snapshot

- **Updated:** 2026-12-24, second snapshot of the day.
- **Daily-use fixes (branch `fix/app-review-daily-use`, which starts from `fix/app-review-bugs`):** the owner asked for the next four findings of the app review, with tests. The new tests were also run against the old code: the ones that cover a change fail there.
  1. **Undo on Home:** completing a task in Today shows "Task completed" with **Undo** for 8 seconds, also after moving to another page. Undo brings back the earlier status, such as "blocked" with its reason (`completeWithUndo` in `hooks/useTodaysTasks.ts`). Goal pages, the calendar and the timeline keep their own copy of the tasks, so both steps refresh them.
  2. **Delete asks first:** tasks (Planner, a goal's Tasks and Plan tabs, the task sheet) and routines open the question that goals already had (`DeleteConfirmDialog`, `DeleteTaskDialog`).
  3. **Habits on Home:** today's check-ins are between Today and Goals (`TodayHabitCheckins`, up to five, then a link to the rest). A habit whose check-ins can't be loaded shows "Try again" instead of an empty circle, here and under Growth.
  4. **Inbox:** the page has a field to add an item (`InboxComposer`). Enter adds, Shift+Enter starts a new line, and the Enter that finishes a Korean syllable doesn't add. Text that isn't added yet stays in memory per user (`hooks/useInboxDraft.ts`), so a failed save or a look at another page doesn't lose it.
  5. **The installed app opens on Home:** `start_url` is `/home`, and the manifest's `id` is `/`, so installed copies stay the same app. An iPhone keeps the start page it was installed with, so `proxy.ts` also sends a signed-in visitor from `/` to Home.
- **Checks for the daily-use fixes:** 3,036 unit tests, the type check, ESLint, Prettier and the build pass locally. Browser checks used made-up data, in Chrome and in WebKit (Safari's engine). Not tested: a real iPhone and a real account.
- **Before that, on `fix/app-review-bugs`:** five bugs from the same review (Settings, failed loads, a new day in an open app, the Recovery lock, the offline screen). Details are in the first 2026-12-24 entry of `HANDOFF_HISTORY.md`.
- **`main` is at `b092da16` (#197).**
- **Database:** nothing was read or changed in either session. According to the 2026-12-10 snapshot, live Supabase still lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.

## Current focus

1. **Merge #200** (`fix/app-review-daily-use`) with "Merge pull request", not "Squash". It already contains #198 (`fix/app-review-bugs`), which GitHub then marks as merged too. #199 (the MCP sign-in hook file) doesn't depend on them. To run the app locally, do `pnpm install` first: the checkout moved from an old branch to the latest `main`.
2. **After it is deployed, check on a real iPhone:** the installed app opens on Home, the offline screen (airplane mode, then tap a tab), the new day after a night, and that notifications still arrive.
3. **Security migrations (owner decision, needs Orbit's OK):** apply them one at a time, SEC-RPC-1 first (`docs/DATABASE_AUDIT_2026-12-07.md`).
4. **Owner decision:** when the privacy settings can't be loaded, all of Recovery stays closed, the Urge page included. Should the Urge page stay reachable then?
5. **Review findings that aren't fixed yet:**
   - My Apps, Growth and Memory aren't in the desktop sidebar, and the search hint shows "⌘K" on Windows.
   - These still act at once, without a question: a saved template in Finance (the X on its chip), "Stop tracking" on a goal's learning metric, own tasks in the exam plan (hidden while AI is off), and removing a member from a shared goal.
   - The task field on the Tasks page doesn't check for a Korean syllable that is still open when Enter is pressed. `InboxComposer` shows how.
   - Contrast in the light theme is just under the 4.5:1 that small text needs: red text on the light red tint ("Overdue", the Delete button) has 4.31:1, and green success messages have 4.25:1.
   - Polish: landing and login still promise AI and notes; cut-off day labels on the Progress chart; fields without labels on the new goal and new phrase forms; a dark status bar over the light app when the phone is in dark mode; titles in the Inbox list skip a heading level.
6. **Carried over from 2026-12-10, not checked again:** the Planner, Finance and Memory screen merges; Growth and Learning follow-ups; one source of truth for Finance; `OPENAI_API_KEY` in Vercel; `RESEND_FROM_EMAIL`; the H-Vault security review and its production setup. Details are in `HANDOFF_HISTORY.md`.

## Notes for the next session

- **Calm UI conventions:**
  - Labels use `text-xs font-medium text-muted-foreground`, not uppercase tracking.
  - Surfaces use `app-surface` or `border-border bg-card`, with `shadow-sm` at most.
  - Use one accent (`primary`). Keep semantic colours only for real states: success, warning and destructive.
  - Use no glows, gradients or looping animation.
  - Global `h1`–`h6` get `text-foreground`, so a heading on a dark panel needs its own `text-white`.
- **Merging a page:** move its code into a component (`git mv`), make the old `page.tsx` a redirect stub with `redirectTarget()`, repoint the nav item's `href` (never its id), and add a row to `legacy-redirects.test.ts`.
- **Changing `public/offline.html`:** raise the number in `OFFLINE_CACHE` in `public/sw.js`, or installed apps keep the old page. The page must stay self-contained.
- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server. Run read-only SQL only, and only with the owner's approval for that run.
- **Builds on this machine** need `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` (Geist font fetch), also for `pnpm build`.
- **Synthetic UI runs:**
  - Since 2026-12-10 `proxy.ts` asks Supabase Auth who is signed in before it sends a page, so the signed-in specs all ended on `/login`. `tests/e2e/auth-stand-in.mjs` now answers it, and `seedSyntheticSession` sets a real cookie. Fixed that way: `daily-simplify` and `ui-route-sweep`. **Still to move to `seedSyntheticSession`:** the specs that seed the session themselves (`ask-hengo-entry`, `finance-*`, `interview-*`, `shell-sticky`, `work-korean`).
  - Playwright starts the stand-in and `next dev` by itself; set the TLS flag above. With `PLAYWRIGHT_BASE_URL`, start both yourself (the header of `auth-stand-in.mjs` says how). The specs mock Supabase REST themselves.
  - Use system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Route sweep: `UI_SWEEP=1 UI_SWEEP_ROUTES=a,b` (query routes work, e.g. `vocab?type=phrases`; an empty entry, `UI_SWEEP_ROUTES=,`, means `/`), `UI_SWEEP_WIDTHS=390,1440`, `UI_SWEEP_LABEL=x`, optional `UI_SWEEP_DARK=1`.
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.
- **Full `pnpm test`** can hit random 5-second timeouts under load. Run a failed file on its own before looking for a bug.
- **Playwright against `next start`:** open at most six pages at once. With twelve, script files stop arriving and every page stays blank, which looks like an app bug.
- **Pages scroll smoothly.** In a browser script, scroll with `behavior: "instant"` before a tap. Otherwise Playwright can tap while the page still moves, and it hits the row next to the button.
- **WebKit (Safari's engine) on `http://127.0.0.1`** loads no scripts, because the CSP has `upgrade-insecure-requests`. Put a small proxy in front that removes only that rule.
