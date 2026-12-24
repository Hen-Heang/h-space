# HANDOFF

## Snapshot

- **Updated:** 2026-12-24.
- **Bug fixes from an app review (branch `fix/app-review-bugs`, from `main` at `b092da16`):** the owner asked for five fixes with tests, then approved the commit and a pull request. The new tests were also run against the old code: the ones that cover a bug fail there.
  1. **Settings:** changing the name erased country, years of experience and learning goal. `userApi.updateDisplayName` now sends only the name (`updateProfile` is gone). After a failed load the page shows an error instead of an empty form that saves defaults.
  2. **Failed loads:** Goals, a goal's page, Goals overview, and the Morning and Weekly reviews show "Couldn't load … Try again" instead of "No goals yet", "may have been deleted" or zeros (`components/ui/load-error.tsx`, `loadFailed` in the hooks, `isNotFoundError`).
  3. **New day:** an app left open overnight shows the new date and loads its data again (`lib/app-day.ts`, `useAppDay`, `NewDayRefresh`). Finance moves on to the new month the same way. It waits until nobody has tapped or typed for 5 minutes, and it leaves a study plan with a running timer alone.
  4. **Recovery:** the lock now fails closed. When the privacy settings can't be loaded, every Recovery page stays behind the PIN or a "Try again" screen, the Urge page included. Plan and Urge no longer load forever without a recovery plan.
  5. **Offline screen:** `public/sw.js` shows `public/offline.html` when a page can't be reached. In production the worker is now registered for every signed-in user, not only with notifications on. It stores nothing else.
- **`main` at `b092da16` (#197).** Merged since the 2026-12-10 snapshot: Learning opens on Today (#191), fairer lesson answers (#190), honest review sessions (#189), no dead ends while AI is off (#188), grammar lessons 25–28 (#187), the new logo (#186), calmer Library filters (#192), mixed review and a forgiving streak (#193), no Quick capture (#194), the project hub note (#195), `FINANCE_READ_ONLY` (#196), and no embedded dev-learning-notes (#197).
- **Database:** nothing was read or changed in this session. According to the 2026-12-10 snapshot, live Supabase still lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.

## Current focus

1. **Review and merge the pull request for `fix/app-review-bugs`.** To run it locally, do `pnpm install` first: the checkout moved from an old branch to the latest `main`.
2. **After it is deployed, check on a real iPhone:** the offline screen (airplane mode, then tap a tab), the new day after a night, and that notifications still arrive.
3. **Security migrations (owner decision, needs Orbit's OK):** apply them one at a time, SEC-RPC-1 first (`docs/DATABASE_AUDIT_2026-12-07.md`).
4. **Review findings that aren't fixed yet:**
   - Habits: the daily check-in is hidden under More › Growth; put it on Home.
   - Completing a task on Home has no undo, and Delete works without asking.
   - My Apps, Growth and Memory aren't in the desktop sidebar, and the search hint shows "⌘K" on Windows.
   - Inbox: nothing in the app can add an item since #194. Add an input or hide the tab.
   - `start_url` in `public/site.webmanifest` should be `/home`; the installed app shows the landing page first.
   - Polish: landing and login still promise AI and notes; cut-off day labels on the Progress chart; fields without labels on the new goal and new phrase forms; a dark status bar over the light app when the phone is in dark mode.
5. **Carried over from 2026-12-10, not checked again:** the Planner, Finance and Memory screen merges; Growth and Learning follow-ups; one source of truth for Finance; `OPENAI_API_KEY` in Vercel; `RESEND_FROM_EMAIL`; the H-Vault security review and its production setup. Details are in `HANDOFF_HISTORY.md`.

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
  - Start `next dev` with the TLS flag above. The sweep mocks Supabase REST itself.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Route sweep: `UI_SWEEP=1 UI_SWEEP_ROUTES=a,b` (query routes work, e.g. `vocab?type=phrases`; an empty entry, `UI_SWEEP_ROUTES=,`, means `/`), `UI_SWEEP_WIDTHS=390,1440`, `UI_SWEEP_LABEL=x`, optional `UI_SWEEP_DARK=1`.
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.
- **Full `pnpm test`** can hit random 5-second timeouts under load. Run a failed file on its own before looking for a bug.
- **Playwright against `next start`:** open at most six pages at once. With twelve, script files stop arriving and every page stays blank, which looks like an app bug.
- **WebKit (Safari's engine) on `http://127.0.0.1`** loads no scripts, because the CSP has `upgrade-insecure-requests`. Put a small proxy in front that removes only that rule.
