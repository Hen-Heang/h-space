## 2026-12-24 - Five bugs found in an app review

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

## 2026-12-26 - Snapshot before Hengo V2 (the 2026-12-10 handoff)

# HANDOFF

## Snapshot

- **Updated:** 2026-12-10.
- **New H-Space logo (branch `feat/new-h-space-logo`, PR open):** the owner picked option A, "Clean orbit": one solid H with a single ring and one planet, same blue→violet→peach colours. `public/icons/h-space-mark.svg` and `favicon.svg` hold the source; every PNG size, `favicon.ico` and `public/H Space Icon.png` were generated from it with sharp. The maskable icon keeps the artwork inside the 80% safe zone. `badge-96.png` (notification badge) and the Hengo chat avatar (`hengo-icon.png`) are unchanged.
- **`OPENAI_API_KEY` is missing from the Vercel `h-space` project (all environments, checked 2026-12-10).** It exists only in Supabase secrets (edge functions, e.g. the daily phrase) and in the Vercel `hen-heang-portfolio` project. So the `/api/ai/*` routes (vocab lookup, sentence check, Korean Coach speech/transcription) can't work in production. The owner will add it; then redeploy and test one AI route.
- **`main` at `fd0fdb1`** (#172 landing hub, #173 hide AI buttons while API AI is off).
- **Screen merge plan (owner request, 2026-12-10):** fewer duplicate screens, so each job has one home. No feature is removed; existing components are composed into fewer pages. One branch and one draft PR per workspace, in this order, each waiting for the owner's review:
  1. Learning — `refactor/merge-learning`, draft PR #182 (owner OK'd the result; not merged yet).
  2. **Growth — `refactor/merge-growth` (this PR, stacked on #182).**
  3. Planner — `refactor/merge-planner`: Tasks List/Calendar + Unsorted inbox, Overview into Home, Roadmap view, goal Plan+Schedule tab.
  4. Finance — `refactor/merge-finance`: Insights this/last month, Recurring filter.
  5. Memory — `refactor/merge-memory`: one Memory page; `/chat?mode=corrections` → Library › Mistakes.
- **Growth (this PR): Habits · Reflect · Recovery · Progress.**
  - `/growth` redirects to Habits (the landing page only linked to the tabs).
  - **Progress** (`/progress`): Stats · Achievements · Timeline in `?tab=`; Stats › Korean (`?part=korean`) is the old `/history` correction history. The page code moved to `components/progress/*`. XP/level comes from one query (`hooks/useAchievementSummary.ts`) shared with the header's level badge.
  - **Reflect** (`/growth/journal`): Journal · Morning · Evening · Weekly in `?template=`; the review pages moved to `components/review/{Morning,Evening,Weekly}Review.tsx`.
  - **Recovery**: Today (`/growth/recovery`: dashboard with an "I have an urge · Pause" button, plus the daily check-in), Plan (`/plan`: When–Then plans, protection, triggers) and Insights (`/insights?section=` patterns · log · history · review, debrief after a slip). Privacy settings open as a sheet (`?settings=open`). `/growth/recovery/settings` stays a page because the lock screen's "Set up this device" path needs a screen without private records behind it. The dashboard header lost its dark panel and glow, and its tools grid (now the Recovery tabs).
  - Every Growth page uses `GROWTH_PAGE_WIDTH` (`max-w-3xl`, `lib/growth/views.ts`).
  - Redirect stubs: `/statistics`, `/achievements`, `/timeline`, `/history`, `/review/{morning,evening,weekly}`, `/growth`, `/growth/recovery/{check-in,plans,triggers,log,checkins,review,debrief}` (`?habitId=` kept). `/focus/*` now goes straight to the new homes.
  - Nav: ids unchanged. Growth tabs are `growth-habits`, `growth-journal` (label "Reflect"), `growth-recovery`, `grow-progress`. Timeline left Memory's tabs (its item still lists under Memory, pointing at `/progress?tab=timeline`). `historyItem` and `timelineItem` match only their old paths, so `/progress` lights Growth.
  - Tests: Growth rows in `legacy-redirects.test.ts`, `lib/growth/views.test.ts`, Growth tab tests in `navigation-shell.test.tsx`.
- **Learning (PR #182): 7 tabs → 3.**
  - **Today** (`/learn`): the daily mission once, as the one-step-at-a-time practice flow (`components/learn/PracticeSession.tsx`, moved from `/practice`). The weekday plan opens as `/learn?view=plan`.
  - **Library** (`/vocab`): one due queue (Memory Lab), one search box, chips Words · Phrases · Grammar · Reading · Mistakes in `?type=` (`lib/learning/library.ts`). The old `?tab=phrases` still works. Courses sit under Words.
  - **Speak** (`/korean-coach`): Coach · Listening (lessons, or `&part=drill`) · Scenarios (voice + text role-play) · Exam Prep, in `?section=` (`lib/learning/speak.ts`). The page code moved to `components/speak/*`.
  - While AI is off, the Speak tab is hidden (`isAiOnlyHref("/korean-coach")`, except `?section=exam`), and the page shows one neutral note instead of a notice per page. Exam Prep keeps working.
  - Old URLs are redirect stubs that keep useful query params (`lib/redirect-target.ts`): `/practice`, `/practice/today`, `/learn/today`, `/phrasebook` (+`?mode=`), `/reading`, `/learn/foundations`, `/korean-coach/mistakes`, `/listening`, `/korean-coach/listening`, `/scenarios`, `/korean-coach/scenarios`, `/interview`. Sub-pages stay real: `/phrasebook/*`, `/reading/[id]`, `/learn/[lessonId]`, `/interview/*`, `/korean-coach/{practice,session,history,preferences}`.
  - Nav: ids unchanged; labels Today / Library / Speak; merged items point at their new href; new item `learn-mistakes`; new `NavMatch.childPathnames` (Library owns `/learn/[lessonId]` while `/learn` is Today).
  - Tests: `app/(main)/legacy-redirects.test.ts` (every old path → new home; later merges add rows), `app/(main)/korean-coach/page.test.tsx` (AI-off note), tab tests in `navigation-shell.test.tsx`.
- **The owner's checkout** is on `main` and keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **Database:** unchanged since the read-only audit (`docs/DATABASE_AUDIT_2026-12-07.md`). Live Supabase still lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.

## Current focus

1. **Review the Growth PR**, then start Planner on `refactor/merge-planner`.
2. **Growth follow-ups (owner decisions):**
   - Unused after this PR, not deleted yet: `components/review/ReviewTabs.tsx`.
   - Recovery settings: a sheet in normal use, and still a page for locked-device setup. Fine, or should setup move too?
   - Progress › Stats has a second switch (Overview · Korean). Korean history could instead become its own Learning view.
3. **Learning follow-ups (owner decisions):**
   - Learning still lands on Library (`/vocab`); Today is the first tab. Should Today be the landing page?
   - Unused after this PR, not deleted yet: `components/learn/ContinueCard.tsx`, `components/learn/TodayPlanList.tsx`, `components/phrasebook/StudyModeTabs.tsx`, `lib/learning/hub.ts` (only used by those two cards).
   - The Phrasebook's own "Start review" card still sits inside the Phrases chip, beside the words queue. Merging the two review queues needs a design.
4. Pick one Finance source of truth (read-only `select max(updated_at) from finance_transactions;` on Neon `luyra` first).
5. **Owner decisions carried over:** database migrations one at a time (SEC-RPC-1 first, needs Orbit's OK); the 14-row test-account cleanup; the retired Notes, archive and Google Calendar data; `RESEND_FROM_EMAIL` in Vercel; delete leftover `E:\Fullstack\h-space-*` folders and merged remote branches.
6. **Carried over:** the ChatGPT-practice acceptance test; MCP for ChatGPT after containment R1 to R3; H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`); Auth V2 owner decisions.

## Notes for the next session

- **Calm UI conventions:**
  - Labels use `text-xs font-medium text-muted-foreground`, not uppercase tracking.
  - Surfaces use `app-surface` or `border-border bg-card`, with `shadow-sm` at most.
  - Use one accent (`primary`). Keep semantic colours only for real states: success, warning and destructive.
  - Use no glows, gradients or looping animation.
  - Global `h1`–`h6` get `text-foreground`, so a heading on a dark panel needs its own `text-white`.
- **Merging a page:** move its code into a component (`git mv`), make the old `page.tsx` a redirect stub with `redirectTarget()`, repoint the nav item's `href` (never its id), and add a row to `legacy-redirects.test.ts`.
- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server. Run read-only SQL only, and only with the owner's approval for that run.
- **Builds on this machine** need `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` (Geist font fetch), also for `pnpm build`.
- **Synthetic UI runs:**
  - Start `next dev` with the TLS flag above. The sweep mocks Supabase REST itself.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Route sweep: `UI_SWEEP=1 UI_SWEEP_ROUTES=a,b` (query routes work, e.g. `vocab?type=phrases`; an empty entry, `UI_SWEEP_ROUTES=,`, means `/`), `UI_SWEEP_WIDTHS=390,1440`, `UI_SWEEP_LABEL=x`, optional `UI_SWEEP_DARK=1`.
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.
- **Full `pnpm test`** hits random 5-second timeouts under load (a different few each run: vault-dashboard, layout, ReplyAttempt, …). They pass when run on their own.

## 2026-12-10 - New logo and missing OpenAI key

- Logo: owner chose option A ("Clean orbit") from three drafts. Replaced `h-space-mark.svg`, `favicon.svg`, favicon PNGs/ICO, app icons 192/512, maskable 512, apple-touch-icon and `H Space Icon.png`. No code changes.
- Found `OPENAI_API_KEY` absent from the Vercel `h-space` project; present in Supabase secrets and the portfolio project.
- Read-only database check: `kori_vocab_cards` has 2,176 cards for 2 users; 127 terms repeat per user (138 extra rows), mostly the same word in different decks, ~30 true copies. Nothing changed.

## 2026-12-07 - Calm UI pass, landing hub, hide AI when off (#162-#173)

# HANDOFF

## Snapshot

- **Updated:** 2026-12-07 (end of day).
- **`main` at `8d3018c`.** Merged today:
  - #162 iPhone 15 Pro Max check, #163 database audit doc, #164 shorter More sheet.
  - The calm UI pass in the style of rexdesk.app: #165 tokens (neutral greys, one blue accent `#0969da` / `#4c8dff`, Geist, solid bottom bar), #166 Home and Planner, #167 Learning, #168 Growth, #169 Settings, shared UI and sign-in (Finance keeps Luyra's look), #171 no animated border beam (the component is deleted).
  - #170 `lib/site-url.ts`: one place for the site's public address.
- **Branch `feat/landing-hub-calm` (this PR):**
  - A hub-first, calm landing page (`app/page.tsx`).
  - The name "Luyra" is no longer shown to users. Owner decision, 2026-12-07: the name is no longer used. Internal names stay: the nav id `apps-luyra`, server code, `apps/luyra` and `docs/LUYRA_MIGRATION.md`.
  - Finance emails now send as "H-Space", unless `RESEND_FROM_EMAIL` in Vercel overrides it. Check that value.
- **The owner's checkout** is on `main` and keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **Worktree cleanup, 2026-12-07:**
  - All finished worktrees were removed, and 34 merged local branches were deleted with `git branch -d`. Remote branches were not touched.
  - Uncommitted work from the old cleanup, work-korean, mcp-consent-fix and siteurl worktrees is backed up in `E:\Fullstack\worktree-backups\`: a `.patch` per worktree, a `.tgz` of untracked files and the base commit.
  - Unmerged local branches kept:
    - `chore/claude-ship-skill-lint-hook`
    - `docs/mcp-live-handoff`
    - `docs/second-brain-home`
    - `feat/spring-migration-inbox`
    - `integrate/luyra-finance`
    - `local/responsive-check`
- **Database:** unchanged since the read-only audit (`docs/DATABASE_AUDIT_2026-12-07.md`). Live Supabase still lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.

## Current focus

1. **Merge this PR**, then check `RESEND_FROM_EMAIL` in Vercel.
2. **Pick one Finance source of truth.** First run `select max(updated_at) from finance_transactions;` read-only on Neon `luyra`. Anything after 2026-11-14 means the stores have diverged and need a reconciliation dry run.
3. **Owner quick items:**
   - Delete the leftover folders in `E:\Fullstack\`, which are mostly `node_modules`: `h-space-calm2`, `h-space-calm5`, `h-space-calm6`, `h-space-siteurl2`, `h-space-iphone`, `h-space-simplify`, `h-space-before`, and `h-space-landing` after this PR.
   - Delete the merged remote branches.
4. **Owner decisions:**
   - Approve the database migrations one at a time. SEC-RPC-1 is recommended first and needs Orbit's OK.
   - The 14-row test-account cleanup.
   - The retired Notes, archive and Google Calendar data.
5. **Carried over:**
   - The ChatGPT-practice acceptance test.
   - AI buttons still show while API AI is off (S1).
   - MCP for ChatGPT, after containment R1 to R3.
   - H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`).
   - Auth V2 owner decisions.

## Notes for the next session

- **Calm UI conventions:**
  - Labels use `text-xs font-medium text-muted-foreground`, not uppercase tracking.
  - Surfaces use `app-surface` or `border-border bg-card`, with `shadow-sm` at most.
  - Use one accent (`primary`). Keep semantic colours only for real states: success, warning and destructive.
  - Use no glows, gradients or looping animation.
  - Global `h1`–`h6` get `text-foreground`, so a heading on a dark panel needs its own `text-white`.
- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server. Run read-only SQL only, and only with the owner's approval for that run.
- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` (Geist font fetch). Add the e2e Supabase env vars when you need mocks.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Route sweep: `UI_SWEEP=1 UI_SWEEP_ROUTES=a,b` (an empty entry, `UI_SWEEP_ROUTES=,`, means `/`), `UI_SWEEP_WIDTHS=430,1440`, `UI_SWEEP_LABEL=x`, optional `UI_SWEEP_DARK=1`.
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.
- `vault-dashboard.test.tsx` can time out under the full suite. It passes on its own.

## 2026-12-07 - Read-only database audit; simpler navigation (#161)

# HANDOFF

## Snapshot

- **Updated:** 2026-12-07.
- **`main` at `c00ddd1`:** #161 (daily navigation, Home and Planner simplification), #160 (H6 migration fix, **not applied live**), #159 (register buttons on phones).
- **The owner's checkout** is on `main` and keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **PR #162, open:** test-only. Adds an iPhone 15 Pro Max (430x932) viewport and a "last item clears the bottom bar" check to `daily-simplify.e2e.ts`. The 430px route sweep with touch passed 89/89.
- **Database audit (read-only), 2026-12-07:** `docs/DATABASE_AUDIT_2026-12-07.md`.
  - **Finance has two writable stores.** H-Space `/finance` reads Neon `luyra`. Luyra moved to Supabase `money-flow`, schema `luyra`, on 2026-11-25 (luyra-web #44). Neon was not reachable, so whether they have diverged is unknown.
  - **Live Supabase lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.** The catalog confirms none of them is applied.
  - **Only cleanup candidate:** 14 leftover rows of the documented end-to-end test account. Not approved yet.

## Current focus

1. **Pick one Finance source of truth.** First run `select max(updated_at) from finance_transactions;` read-only on Neon `luyra`. Anything after 2026-11-14 means the two stores have diverged and need a reconciliation dry run.
2. **Owner quick items:**
   - Merge #162.
   - Delete the merged remote branches (#158 to #161). The git guard blocks pushes from a `main` checkout.
   - Remove the leftover folders `E:\Fullstack\h-space-iphone`, `h-space-simplify` and `h-space-before`.
3. **Owner decisions:**
   - The 14-row test-account cleanup.
   - Archive or keep retired Notes data, the `archive` schema, the Google Calendar table and the old Money Flow `public` Finance tables.
   - A staging run for the unapplied MFA, admission and SEC-RPC-1 migrations.
4. **Carried over:**
   - The ChatGPT-practice acceptance test.
   - AI buttons still show while API AI is off (S1).
   - MCP for ChatGPT, after containment R1 to R3.
   - H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`).
   - Auth V2 owner decisions.

## Notes for the next session

- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server. Run read-only SQL only, and only with the owner's approval for that run.
- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Opt-in specs:
    - `DAILY_SIMPLIFY=1` (`daily-simplify.e2e.ts`, stateful PostgREST mock)
    - `UI_SWEEP=1 UI_SWEEP_TOUCH=1 UI_SWEEP_WIDTHS=430` (iPhone 15 Pro Max)
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.

## 2026-12-03 - Calm Home/Finance merged (#153); public-registration direction

# HANDOFF

## Snapshot

- **Updated:** 2026-12-03.
- **`main` at `0cf6ee7`** (#153 calm Home and Finance Overview, merged; before it #152 touch targets, #151 e2e Supabase session — the 2026-11-30 UI plan's steps 0, 1 and 3 are merged).
- **Direction, 2026-12-03 (docs only):** public registration with one private workspace per user is approved; Supabase Auth stays the identity provider and h-space-api is the planned resource server. Nothing is built or switched on — `/register` is still the invite-only notice. Instructions updated in `AGENTS.md`, `apps/web/AGENTS.md` and `docs/SPRING_EXIT_PLAN.md`. The owner's checkout keeps unrelated uncommitted work (`apps/web/lib/api/finance-client.ts`, `docs/AI_INTEGRATION_UPGRADE_PLAN.md`, `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`); leave it alone.
- **Branch `ui/home-finance-calm` (merged as #153):** quieter Home and Finance Overview, UI only — no data, API, calculation or auth change.
  - **Home:** peer sections Today (up to 5 tasks, "+N more" links to Tasks) · Goals | Habits today · Korean practice · Shortcuts. Goal health is the status beside the title; task completion is a separate neutral bar. My Apps + Continue merged into one Shortcuts list (recents, then apps, each once, none Home already links to — `mergeHomeShortcuts`, tested); home `ContinueCard` deleted.
  - **Finance Overview:** month → cash flow → budget (top 4 categories, neutral "% of budget") → Needs attention (moved up; the only coloured warning) → recent activity → Details (Financial health as a `<details>` row, Analytics, Review). Daily spending chart left Overview (Analytics has it). The two "left" figures are labelled; the guide's is hidden when equal (`dailyGuideFigures`, tested). 375px height 3,490 → 2,748px.
  - Responsive follow-up: shared `ROW_LINE`/`ROW_TITLE`/`ROW_AMOUNT` row classes stop 320px titles being cut to a word and amounts splitting mid-number (Transactions, Recent activity, Budgets, Subscriptions, Analytics); Analytics summary is one column below 360px. Sweep: Home + all 8 Finance routes × 7 widths, light, dark and touch — no overflow.
  - Docs: `apps/web/docs/finance-redesign.md` §8, `docs/design-system.md` §5, `apps/web/AGENTS.md` (/home bullet); Obsidian note `second-brain/Work & Projects/H-Space/UI - Calm Home and Finance.md`.
  - Checks: vitest 239 files / 2,587 tests, ESLint 0 errors (7 old warnings), `next build` (needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` here for Google Fonts), Playwright `finance-overview` 9/9 (one rerun), UI sweep Home + 5 Finance routes with no overflow. Screenshots: `apps/web/test-results/ui-sweep/calm-before|calm-after/`.

## Current focus

1. **`ui/home-finance-calm` is merged (#153); owner decisions from it remain.** Decide: keep Daily spending off Overview? Is "Shortcuts" the right name?
2. **UI plan, remaining steps** (from 2026-11-30): 2 shell (header Settings icon, 39-link More sheet), 4 Planner, 5 Learning, 6 My Apps / Settings / Vault on a shared `SettingsGroup`, 7 full re-sweep + keyboard pass. Step 3 (Finance Overview) is covered by this branch.
3. **Not done in this round:** the transaction entry sheets (unchanged), a keyboard/screen-reader and 200% zoom pass on the new Home and Overview, Home dark-mode screenshots.
4. **Owner decisions still open:** glass bottom bar; where My Apps and H-Vault live in the desktop sidebar; "Ask Hengo" label at 320px.
5. **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`) and **Auth V2 owner decisions** — unchanged; see the 2026-11-30 and 2026-11-27 history entries.

## Notes for the next session

- Synthetic UI runs: start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`; Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`, system Chrome, `--workers=1`. Stop the dev server before the full vitest run.
- Next's dev indicator covers the bottom bar's More tab in screenshots; hide `nextjs-portal` in scratch scripts.

## 2026-12-07 - Daily navigation simplification (#161, before merge)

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

## 2026-12-03 - Korean ChatGPT practice (#157); MIN-08 no paid AI

# HANDOFF

## Snapshot

- **Updated:** 2026-12-03.
- **`main` at `87156a2`**: #156 (SEC-01A, API AI and Notion capture off by default), #155 (SEC-RPC-1 containment migration, merged, **not applied live**), #154 (public multi-user direction), #153 (calm Home and Finance).
- **The owner's checkout** keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **Owner decision MIN-08 (2026-12-03):** H-Space works without paid AI calls.
  - Korean coaching happens in ChatGPT on each user's own account; vocabulary capture, flashcards, Planner and Finance stay in H-Space.
  - In-app use of a ChatGPT subscription is a future option only, and needs verified eligibility under OpenAI's official program.
  - Recorded in the owner's Obsidian vault (`E:\second-brain`, PR [second-brain#10](https://github.com/Hen-Heang/second-brain/pull/10), open):
    - *HS11 Learning*: paid-AI vs independent actions, the first PR spec, the starter prompt and the acceptance test.
    - *15 AI Integration Upgrade Audit*: route behaviour and the later MCP step.
    - *14 Playbook §11.1*: MIN-08 row.
- **Branch `feat/korean-chatgpt-practice` → PR [#157](https://github.com/Hen-Heang/h-space/pull/157), open, not merged.** Adds "Practice in ChatGPT" to Korean Coach. Frontend only: no API, flag, schema or CSP change.
  - **The card:** an editable workplace-Korean starter prompt (natural correction, English meaning, Khmer line), with Copy prompt, Open ChatGPT (new tab) and Reset prompt.
  - **Where:** mounted outside the dashboard's loading/error branches on `/korean-coach`, so it shows even when Coach data doesn't load.
  - **Vocabulary is unchanged:** new words are still saved through Vocabulary → Add word. There is no Khmer field on `kori_vocab_cards`.
  - **Files:** `apps/web/lib/korean-coach/chatgpt-prompt.ts` (+ test), `apps/web/components/korean-coach/ChatGptPracticeCard.tsx` (+ test), `apps/web/app/(main)/korean-coach/page.tsx`.
  - **Checks:**
    - vitest 245 files / 2,666 tests
    - ESLint 0 errors (7 old warnings)
    - `next build` passes
    - UI sweep of `/korean-coach` and `/vocab` at 320/375/768/1440, no overflow. Screenshots in `apps/web/test-results/ui-sweep/chatgpt-practice/`.
  - **Not run:** dark mode, touch emulation, keyboard/screen-reader pass, and the acceptance test on a Vercel preview.

## Current focus

1. **Review and merge #157 and second-brain#10.** Then run the acceptance test on a preview with `AI_FEATURES_ENABLED` unset: copy the prompt → practise in ChatGPT → add a word → review it as a flashcard, on desktop and mobile.
2. **Gaps with API AI off:**
   - **Audio:** all pronunciation and listening audio is OpenAI text-to-speech only (`components/ui/SpeakButton.tsx`, `/api/ai/tts`) and now fails silently. A browser `speechSynthesis` fallback is the next learning-side PR. `CoachAudioPlayer` already does this in mock mode.
   - **AI buttons still show** (#156 is server-only): Ask Hengo, Coach practice, deck builder, hints, daily phrase. Hiding them is scope cleanup S1.
3. **MCP for ChatGPT is later.** It comes only after the MCP containment (R1–R3) and only if the target ChatGPT account supports custom connectors. Read-only first, with an Alice/Bob isolation test in staging.
4. **Carried over:**
   - **#153 owner decisions:** Daily spending off Overview? "Shortcuts" name?
   - **UI plan steps:** 2 (shell), 4 (Planner), 5 (Learning), 6 (`SettingsGroup`), 7 (re-sweep and keyboard pass).
   - **Other owner decisions:** glass bottom bar; where My Apps and H-Vault go in the sidebar; "Ask Hengo" label at 320px.
   - **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`).
   - **Auth V2 owner decisions.**
   - **SEC-RPC-1 live apply:** owner decision, after an Orbit caller check.

## Notes for the next session

- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
  - Run Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`, system Chrome and `--workers=1`. `/korean-coach` is already in the sweep's route list.
  - Stop the dev server before the full vitest run.
- Next's dev indicator covers the bottom bar's More tab in screenshots; hide `nextjs-portal` in scratch scripts.
- The owner's Obsidian vault is `E:\second-brain`, its own Git repo, with PRs to `Hen-Heang/second-brain`. The in-repo `second-brain/` folder is a different, small vault.

## 2026-11-30 - UI/UX audit; steps 0 and 1 as PRs

# HANDOFF

## Snapshot

- **Updated:** 2026-11-30.
- **`main` at `c26294a`** (#150, Auth V2 results docs). The owner's checkout keeps unrelated uncommitted work (`apps/web/lib/api/finance-client.ts`, `docs/AI_INTEGRATION_UPGRADE_PLAN.md`, `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`); leave it alone.
- **UI/UX redesign audit (2026-11-30), source + rendered.** 17 signed-in routes × 7 widths (320–1440), light and dark, plus More sheet, Finance quick add, task composer, Vault add dialog and Settings keyboard order; synthetic data only. No horizontal overflow anywhere. Findings and the ordered plan were delivered in the session (not yet written into `apps/web/docs/ui-redesign-audit.md`); the open PRs are steps 0 and 1:
  - **PR `test/e2e-supabase-session` (step 0):** eleven e2e specs still seeded the pre-2026-11-21 `hspace-auth` session, so every signed-in spec (and the UI sweep) was measuring `/login`. New `tests/e2e/synthetic-session.ts` seeds a Supabase-format session (`koriai-auth`); the sweep also answers every `/api/**` call itself. Local: 70/72 pass in the ten specs (1 skip by design, 1 dev-compile timeout that passes on rerun); sweep renders signed in again.
  - **PR `fix/ui-touch-targets-and-labels` (step 1):** 44px touch targets for Vault's view switch, layout toggle and row website link, phrase-card actions and filter chips, Finance's "needs attention" link (via an `after:` hit area), and **every `DropdownMenuItem`** (the shared item was ~28px on touch); the phrasebook filter badge 11px → 13px; Settings' Display name input gets a real label (new `settings/page.test.tsx`, fails on the old code). Vault: classes only. Local: vitest 239 files / 2,580 tests, `tsc`, ESLint, `next build` clean; measured 44–45px at 375px with touch emulated.

## Current focus

1. **UI plan, next steps after the two PRs** (each its own PR, owner approves each): 2 shell (drop the header Settings icon — the title is cut to "O." at 320px; trim the 39-link More sheet and its two "Overview" items), 3 Finance Overview (3,490px at 375; reorder Needs attention, fewer rows on phones, label the two "left" figures — no calculation change), 4 Planner (goal-detail double back/title, Tasks layers + retry), 5 Learning (`/learn` duplicate tiles, `/practice` double gutter, `/practice/today` tabs and blue), 6 My Apps / Settings / Vault on a shared `SettingsGroup` (Vault layout only), 7 full re-sweep + keyboard pass.
2. **Owner decisions for the UI plan:** keep or flatten the glass bottom bar; where My Apps and H-Vault live in the desktop sidebar (today only via Home, Settings' "Workspace › My Apps" row and the Quick Switcher — keep that row until decided); whether "Ask Hengo" stays labelled at 320px.
3. **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`): `VAULT_DATABASE_URL` isn't set in Vercel and the `vault_app` role doesn't exist yet in Neon `h-space-api` / `hspace`. Next: the Neon-branch test of the role SQL in `docs/SPRING_EXIT_PLAN.md`, then production. (Unchanged since 2026-11-27.)
4. **Auth V2 owner decisions** H6, H12, H13, H14, H15 and the live read-only audit — see the 2026-11-27 history entry.

## Notes for the next session

- Synthetic UI runs: start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false` (demo vault, nothing can reach the live database) plus `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`; Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`, system Chrome, `--workers=1`. Stop the dev server before the full vitest run, or ~40 tests time out.
- Next's dev indicator covers the bottom bar's More tab in screenshots and blocks clicks on it; hide `nextjs-portal` in scratch scripts.
- Audit screenshots (git-ignored) are in the owner's checkout under `apps/web/test-results/audit-1130/`.
- Agent worktrees from this session: `E:\Fullstack\h-space-ui-audit` (step 0) and `E:\Fullstack\h-space-ui-pr1` (step 1). Remove them with the owner's OK once the PRs merge.

## 2026-11-27 - Auth V2 merged and deployed (production checks)

# HANDOFF

## Snapshot

- **Updated:** 2026-11-27 (afternoon, after merge and deploy).
- **Checkout:** `main` at `15ad78e` (#148 merged 04:23 UTC by the owner). Owner's checkout had unrelated uncommitted work (`apps/web/lib/api/finance-client.ts`, `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`); leave it alone.
- **#148 merged: Auth V2 web side, every new path OFF** (`feat/auth-v2-web`, merge `15ad78e`). Backend counterpart h-space-api #58 (merge `7c3adf0`). Design: owner's vault notes "API Migration" 10-13; details `apps/web/docs/auth-v2.md`.
  - Off unless set: `NEXT_PUBLIC_HSPACE_ADMISSION=enforce` (admission after the first factor and on app entry), `NEXT_PUBLIC_AUTHV2_INBOX_BACKEND=spring` + `NEXT_PUBLIC_AUTHV2_API_URL` (Inbox on h-space-api's pilot), `NEXT_PUBLIC_FEATURE_GITHUB_SIGN_IN=true` (isolated PKCE + `/auth/callback`).
  - **Always on:** the TanStack Query cache is cleared when the signed-in user changes or signs out.
  - Migration `supabase/migrations/20261127120000_kori_app_access.sql` is in the repo but **NOT applied** to the shared Supabase project. Ordering hazard with `20261121120000_require_mfa_when_enrolled.sql` documented in both (decision H6).
- **Review:** Codex found one P2 per PR, all fixed with a regression test that failed on the old code first: onboarding profile read ran before admission (`6ee13d6`); admission reply not bounded while reading the body (h-space-api `e7639e4`); Inbox import runbook vs. the new `app_users` FK (h-space-api `572e20d`). Codex re-review clean on both final heads; all three threads resolved. No human review; CodeRabbit skipped (manual trigger needed).
- **Checks:** CI green on both final heads (web Lint & Format, Test, Build Verification, Quality Gate; api `build` + hub-api / engineering-api image smoke tests). Locally: vitest 238 files / 2,578 tests, `tsc` clean, lint 0 errors / 6 old warnings, `pnpm build:web` passed; backend `clean build` 494 tests; throwaway-cluster SQL test 13/13; synthetic browser pass 14/14 at 320/375/430/1280.
- **Production web (checked in Chrome on the owner's session, read-only):** `/home` and `/inbox` load with no console errors; no `kori_app_access` request (admission off); Inbox reads Supabase `kori_inbox_items` (200), no h-space-api call; `/auth/callback` is live and answers "GitHub sign-in isn't enabled for H-Space"; session intact afterwards.
- **Railway (`tranquil-learning` / `h-space-api`, read-only):** deployment `eb51177a` of `7c3adf0` is SUCCESS; hub-api started in 6.7 s on `prod`, no errors since; pilot and old Supabase bridge both off. **V3 (`app_users`) confirmed applied**, read-only on the sandbox's Neon database (`h-space-api-railway-sandbox` / `jwt_auth`): `flyway_hub_schema_history` shows `3 | app users | success`, installed 04:23:54 UTC during that deploy, and `inbox_items_user_id_fkey` references `app_users`. (`prod` logs at WARN, so Flyway's lines never show in Railway's logs.) The service has no public domain.

## Current focus

1. **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`): `VAULT_DATABASE_URL` isn't set in Vercel and the `vault_app` role doesn't exist yet in Neon `h-space-api` / `hspace` (default branch is named `production`). Read-only checks 2026-11-27: the owner's `users` row exists there (so no 409), with 1 keyset and 80 items; vault tables are owner-only for `PUBLIC`; RLS is off on them (isolation is the app's `user_id`-scoped SQL). Next: the Neon-branch test of the role SQL in `docs/SPRING_EXIT_PLAN.md`, then production.
2. **Owner decisions before enabling anything:** H6 (MFA RLS migration vs. the admission table), H12 (Inbox requires aal2), H13 (apply + seed `kori_app_access`, staging first), H14 (TTL / revocation, with Orbit), H15 (GitHub provider). H4 is now live in the sandbox (merged).
3. **Live read-only audit** still pending: Supabase signing keys, access-token TTL, grants/RLS, providers and redirect URLs.
4. **Not verified in production:** sign-in / code step / sign-out flows and the cache reset on account switch (need a sign-out; agents can't enter passwords).
5. Not built: Inbox data copy / cutover (P1), provider link/unlink, global logout UI, admission coverage for other tables / RPCs / storage / MCP.
6. Railway: `OWNER_EMAIL` is still unset (startup log). Earlier items in the 2026-11-25 history entry (Neon autoscaling, H-Vault `vault_app` role, stale Vercel variables, ...) still stand.

## Notes for the next session

- Machine notes as in the 2026-11-25 history entry: `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` for build/dev; Chrome via Playwright for phone widths. `curl` to production fails here (TLS inspection); use Chrome.
- Local Auth V2 run: h-space-api `docs/auth-v2.md` ("Run it locally") + `apps/web/docs/auth-v2.md`. Port 3000 was busy; 3001 worked (set backend `CORS_ALLOWED_ORIGINS`).
- `.env*` files are deny-listed for agents, so `.env.example` doesn't list the four new variables; they're in `apps/web/docs/auth-v2.md`.
- Agent worktrees from this session: `E:\Fullstack\h-space-auth-v2` and `E:\API\h-space-api-auth-v2` (both now on `docs/auth-v2-results`). Remove them with the owner's OK once that docs PR is merged.

## 2026-11-27 - Auth V2 branch snapshot (before review and merge)

# HANDOFF

## Snapshot

- **Updated:** 2026-11-27.
- **This snapshot is on branch `feat/auth-v2-web`** (worktree `E:\Fullstack\h-space-auth-v2`, from `origin/main` `c15101f`). Nothing committed, pushed or deployed; `main`'s HANDOFF is still the 2026-11-25 one. The owner's checkout keeps its unrelated uncommitted work untouched.
- **Auth V2, local implementation (owner's vault "API Migration" notes 10-13).** All new paths are **off by default**; see `apps/web/docs/auth-v2.md`.
  - Admission (`NEXT_PUBLIC_HSPACE_ADMISSION=enforce`): checked after the first factor and on app entry, fail-closed, before MFA and profile bootstrap.
  - Inbox on h-space-api's pilot (`NEXT_PUBLIC_AUTHV2_INBOX_BACKEND=spring` + `NEXT_PUBLIC_AUTHV2_API_URL`): typed client, session probe, enrollment / denied / unavailable states.
  - Optional GitHub sign-in (`NEXT_PUBLIC_FEATURE_GITHUB_SIGN_IN=true`): isolated PKCE client + `/auth/callback`; provider NOT configured, no real round trip.
  - Always on: the query cache is cleared when the signed-in user changes (it wasn't before).
  - Migration `20261127120000_kori_app_access.sql` **authored, not applied**; tested on a throwaway local cluster (`supabase/tests/kori_app_access.test.sh`, 13 checks). Its ordering hazard with `20261121120000_require_mfa_when_enrolled.sql` is documented in both places.
- **Backend half:** h-space-api branch `feat/auth-v2-backend` (worktree `E:\API\h-space-api-auth-v2`), `docs/auth-v2.md` there.
- **Local checks (2026-11-27):** full `vitest` run, `tsc` clean, lint 0 errors / 6 old warnings, `pnpm build:web` passed; synthetic browser pass 14/14 at 320/375/430/1280 against a local h-space-api + stub. Exact counts are in the session report.

## Current focus

1. **Owner decisions before any merge:** H4 (`app_users` FK change in h-space-api V3), H6 (how the MFA RLS migration and the admission table coexist), H12 (Inbox aal2), H13 (admission table and seeding), H14 (TTL / revocation, Orbit), H15 (GitHub).
2. Live read-only audit still pending (signing keys, TTL, RLS/grants, providers, redirect URLs).
3. Not built: Inbox data copy / cutover (P1), link/unlink providers, global logout UI, admission coverage for other tables / RPCs / storage / MCP.
4. Everything in the 2026-11-25 entry of `HANDOFF_HISTORY.md` that isn't superseded still stands (Neon autoscaling, H-Vault `vault_app` role, Railway variables, ...).

## Notes for the next session

- Same machine notes as before (`HANDOFF_HISTORY.md` 2026-11-25): `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` for build/dev; Chrome via Playwright for phone widths.
- Port 3000 was busy with another dev server; the local Auth V2 pass used 3001 (backend `CORS_ALLOWED_ORIGINS` set accordingly).
- `.env*` files are deny-listed for agents, so `.env.example` was not updated; the four new names are in `apps/web/docs/auth-v2.md`.

## 2026-11-25 - Finance MFA, vault step-up and Neon outage handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-25.
- **Checkout:** `main` at `be7fcbf` (#144, #145 and #146 merged). The owner's checkout still has unrelated uncommitted work that isn't ours: a whitespace-only change to `apps/web/lib/api/finance-client.ts`, plus untracked `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/` and `second-brain/.obsidian/workspace.json`. Leave them alone.
- **#144 merged: Finance requires two-step verification on an account that has it** (`fix/finance-require-mfa`, merge `ba03e5e`).
  - `requireFinanceSession` (`lib/server/finance/auth.ts`) answers **403 `MFA_REQUIRED`** to an `aal1` session when the account has a verified authenticator. Same rule as the sign-in gate and `kori_mfa_requirement_met()`, which can't cover finance because it lives in Neon.
  - Accounts without an authenticator are unaffected; the crons use `CRON_SECRET`.
  - The token helpers moved to `lib/server/session-mfa.ts`; the vault re-exports them and keeps its stricter rule.
- **#145 merged: the H-Vault card no longer says passwords stay in Bitwarden** (`fix/vault-project-copy`, merge `a3e95e3`). `lib/projects.ts` (public landing page and My Apps) now describes browser-side encryption and "Independent security review pending"; the delete dialog and a nav comment were fixed too.
- **#146 merged: H-Vault reset and keyset replacement need a fresh code and are capped** (`feat/vault-step-up`, merge `be7fcbf`).
  - **Fresh code:** `requireRecentMfa` (`lib/server/vault/auth.ts`) requires the newest `totp` entry in the verified token's `amr` to be at most 5 minutes old, else 403 `VAULT_STEP_UP_REQUIRED`. Creating the first keyset needs no code.
  - **Browser:** `VaultStepUpDialog` verifies a code with `mfa.challengeAndVerify` on the browser's own session, and `lib/api/vault-http.ts` resends the request once.
  - **Cap:** at most 5 replacements plus resets per user per hour, counted from the user's `audit_logs` rows in the same statement as the write; over it, 429 `VAULT_RATE_LIMITED`.
  - **Needs one more grant** on the not-yet-created `vault_app` role: `grant select (user_id, event_type, created_at) on audit_logs to vault_app;` (added to the role SQL in `docs/SPRING_EXIT_PLAN.md`). Without it only reset and keyset replacement fail.
  - **SQL checked on a throwaway local PostgreSQL 18** as a role with exactly those grants: 5 replacements pass, the 6th is refused, a reset over the cap deletes nothing, and the role can't read other `audit_logs` columns.
  - **Not verified:** that Supabase's `amr` carries timestamps for this project (it fails safe: the action keeps asking and is refused), and the dialog in a browser.
- **Local checks (#146, the last):** `pnpm test` 231 files / 2,529 tests, `tsc` clean, lint 0 errors / 6 old warnings, Prettier clean, `pnpm build:web` passed. CI passed on all three PRs.
- **Neon is back, now on a paid plan.** The owner moved the Neon org to the **Launch** plan (usage-billed) on 2026-11-25; the `h-space-api` project came back at 01:20 UTC with a new consumption period. Finance (Neon `luyra`) should load again; **not checked in the browser**.
  - Outage cause, verified with `neonctl operations list`: the compute ran without a single suspend from 2026-11-09 18:41 to the quota cut-off on 2026-11-19 12:04 UTC. Each Spring prod pool kept one idle connection (`minimum-idle: 1`) and HikariCP pings it every 2 minutes, so Neon's 5-minute suspend never triggered. Fixed in h-space-api #39 (`minimum-idle: 0`, 60 s idle timeout). `docs/SPRING_EXIT_PLAN.md` "Why" is corrected here; it used to blame `api-core`'s pool settings, which each module's own `application-prod.yml` overrides.
  - The project's default compute ceiling is **8 CU** (`neonctl projects get`); the real compute's setting wasn't readable with `neonctl`.
- **h-space-api is now a learning sandbox, not archived** (owner, 2026-11-25). It deploys to **Railway** (project `tranquil-learning`, service `h-space-api`, Hobby plan, from `main`). h-space-api #39 and #40 (Dockerfile without the Gradle cache mount Railway rejects) are merged. At the last check the service had **no variables**, so it can't start yet. The web app still doesn't call it, and it must use its **own** database and no `SUPABASE_*` variables.
- **Railway also has two offline legacy projects** with Postgres volumes: `zucchini-simplicity` (`koriai-backend`, the old `apps/api`, build failed 4 months ago) and `vstv-api`. Railway usage this period: $0.00.

## Current focus

1. **Owner, Neon console:** set the `h-space-api` compute's autoscaling maximum to 0.25–1 CU and confirm scale-to-zero (5 min). Then open `/finance` to confirm the data loads.
2. **To bring H-Vault back (needs owner approval):** create `vault_app` with the SQL in `docs/SPRING_EXIT_PLAN.md` (now with the `audit_logs` column grant; use SQL, not Neon's "New role" button), test it on a Neon branch, set `VAULT_DATABASE_URL` in Vercel, unlock `/vault`. Then **change the master password once**: the code prompt should appear and the change succeed. That confirms `amr` has timestamps. If a correct code is still refused, it doesn't (see `latestTotpAt`). Then copy any Spring-only `inbox_items`.
3. **Owner, Railway sandbox:** a separate database (new Neon project or Railway Postgres, never `hspace`/`luyra`), then the variables (`SPRING_PROFILES_ACTIVE=prod`, `DB_*`, new `JWT_SECRET` and `MFA_ENCRYPTION_KEY`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `OWNER_EMAIL`). Afterwards check the deploy log and that the new database suspends after 5 quiet minutes.
4. **Owner, Supabase dashboard:** Google provider client ID, `{{ .Token }}` in the Magic link template, the reset-password redirect URLs.
5. **Owner:** enroll an authenticator and a backup under Settings → Security (Finance then requires the code too, #144); apply the MFA database rule only with an explicit go-ahead.
6. **Owner, security:** confirm the old VPS and its `.env` (Supabase service-role key, legacy JWT secret) are destroyed; decide on rotating the legacy Supabase JWT secret (affects Orbit). Delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL` from Vercel and `apps/web/.env.example`.
7. **Idea, not planned yet:** an isolated `engineering-api` in h-space-api (project registry, Neon usage guard, CI status), verifying Supabase tokens through the project's JWKS, on its own Neon project.
8. **Open PRs to decide:** h-space #116 (old MCP handoff; conflicts with `main`; includes a migration) and h-space-api #37 (MCP OAuth through Spring; outdated since MCP is back on Supabase OAuth). Likely close both. h-space-api branch `chore/dependabot-and-client-ip` (Dependabot + trusted-proxy client IP, no PR).
9. **Carried over:** the independent H-Vault audit (must now cover `/api/vault` with step-up and the cap) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups; whether `apiError`'s 500 path should log only the error's name and SQLSTATE; paused habits (a "Pause" action and list); stale docs (`README.md` "two backends", `docs/ECOSYSTEM-INTEGRATION.md` "doesn't call Neon", `docs/MONOREPO_MIGRATION.md`, `.env.example`); unused `@sentry/nextjs`, `zustand`, `@tanstack/react-table`; Playwright and the Supabase SQL test aren't run in CI.

## Notes for the next session

- **Windows machine:** `python` is the Microsoft Store stub, so edit files with the editor tools or `node`. `pnpm build:web` needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` here, or `next/font` can't fetch Google Fonts through TLS inspection. Same flag for `pnpm dev:web`.
- **Merging:** the agent can't merge here (`.claude/settings.json` denies `gh pr merge`). The owner runs `! gh pr merge <n> --merge --repo Hen-Heang/h-space`; the `--repo` matters when the session was started in h-space-api. Confirm with `gh api repos/Hen-Heang/h-space/pulls/<n>`.
- **Worktrees for agent work:** the owner's checkout has uncommitted files, so this session worked in `git worktree add -b <branch> <dir> origin/main` (plus `pnpm install --frozen-lockfile`) and removed each worktree after its merge.
- **Neon, read-only:** `neonctl` is installed and signed in. Pass `--org-id` (from `neonctl orgs list`) and `< /dev/null`, or it waits on an interactive prompt. `neonctl operations list --project-id <id>` shows when the compute started and suspended; it's control-plane only and doesn't wake the compute.
- **Screenshots at phone width:** the Chrome extension's `resize_window` doesn't shrink a maximized window. A short Node script with `@playwright/test`'s `chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" })` and a 375px viewport works.
- **Checking signed-in UI without the owner's password:** a throwaway dev-only route that renders the page inside its own `QueryClientProvider` with a fake API works well. Delete it before committing.
- **Chrome:** several browsers are connected. The first `navigate` after creating a tab sometimes doesn't stick, so navigate twice and confirm the URL. Don't reuse the owner's tab.
- **Stashes:** `stash@{0}` and `stash@{1}` (2026-11-09 handoff notes) are covered by #141. Drop them only with the owner's OK.
- **Merged branches still on origin:** `fix/finance-require-mfa`, `fix/vault-project-copy`, `feat/vault-step-up`, `docs/handoff-history-mcp-live`, `feat/habits-daily-checkin`, plus the older ones in the 2026-11-22 entry. Delete only with the owner's OK.
- Production logs: `vercel logs --project h-space --since 15m --level error --expand` from `apps/web`.
- Agents can't enter passwords.

## 2026-11-23 - Habits week row handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-23.
- **Checkout:** `main` at `12f9237` (#141 and #142 merged). The owner's checkout has unrelated uncommitted work that isn't ours: a whitespace-only change to `apps/web/lib/api/finance-client.ts`, plus untracked `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/` and `second-brain/.obsidian/workspace.json`. Leave them alone.
- **#142 merged: habits are quicker to track every day** (`feat/habits-daily-checkin`, merge `12f9237`). No schema, RLS or API change: it uses the same `kori_habits` / `kori_habit_checkins` calls in `lib/api/habits.ts`.
  - **Week row:** each card on `/growth/habits` has the last 7 days as toggles (`components/habits/WeekStrip.tsx`), so a missed day is filled in from the list. Days before the habit started are disabled, as in `CheckinCalendar`.
  - **Instant check-ins:** `useHabitCheckins.toggleCheckin` (`hooks/useHabits.ts`) updates the query cache first. A failed save flips only that date back and shows a sonner toast. A second tap on a date still saving is ignored. It returns `true` once saved; the detail page celebrates only then. The Home widget and the detail calendar get this too.
  - **Today's progress:** "N of M done" with a bar on `/growth/habits`, via `useHabitsDoneToday` (`useQueries` over the cards' existing per-habit queries, so no extra requests).
  - **Pure helpers** in `lib/habits.ts`: `isDoneOn`, `withCheckin`, `lastNDates`.
  - **Local checks:** `pnpm test` 229 files / 2,499 tests (20 new), `tsc` clean, lint 0 errors / 6 old warnings (none in habit files), `pnpm build:web` passed.
  - **Browser check:** done with a temporary dev-only page (deleted, never committed) that rendered the real page over an in-memory fake `habitsApi` with synthetic habits. Today and backfill taps update at once; a simulated failed save rolls back with the toast; at 375px (light and dark) no horizontal overflow and day buttons are 41×50px; 768px and desktop fine.
  - **Not checked:** signed in with real data, on a real iPhone, or in production after the deploy.
- **#141 merged** (`06e3282`): restored the 2026-11-09 "MCP sign-in live in production" entry in `HANDOFF_HISTORY.md`. It had only ever been in a local working copy.
- **#140 merged** (finance exchange-rate log: name and SQLSTATE only, never the message). Not yet checked in production.
- **Merging:** three browser merges of #141 didn't register (the API kept answering `merged: false`). The owner's own `! gh pr merge <n> --merge` merged #141 and #142 at once. Use that first; always confirm with `gh api repos/Hen-Heang/h-space/pulls/<n>` before pulling.
- **Unchanged from 2026-11-22, not re-checked today:** the Neon `h-space-api` project is suspended by quota until 2026-12-01, so Finance (Neon `luyra`) and H-Vault (Neon `hspace`) are down. H-Vault also needs `VAULT_DATABASE_URL` in Vercel production. The MFA database rule `20261121120000_require_mfa_when_enrolled.sql` is not applied. Details in the 2026-11-22 history entry.

## Current focus

1. **Owner: try habits in production** once the #142 deploy is live. On the phone: tap today, backfill yesterday from the week row, and check the Home widget follows. Watch for anything that feels slow or unclear.
2. **Owner: Neon decision.** Wait for the 2026-12-01 reset or upgrade the `h-space-api` Neon project. Finance and H-Vault depend on it. Once it's back, open `/finance` to confirm the data loads.
3. **To bring H-Vault back (after Neon, needs owner approval):** the six steps in the 2026-11-22 history entry (focus item 2): create the `vault_app` role with SQL (not Neon's "New role" button), check its grants, repeat the local role test on a Neon branch, set `VAULT_DATABASE_URL`, unlock `/vault`, copy any Spring-only `inbox_items`.
4. **Check #140 in production:** while Neon is down, a `/finance` visit should log a single line, `[finance] cached exchange rate lookup failed: database unavailable (Neon compute quota or endpoint state)`.
5. **Owner, Supabase dashboard:** Google provider client ID, `{{ .Token }}` in the Magic link template, the reset-password redirect URLs. Until then only password sign-in works.
6. **Owner:** enroll an authenticator and a backup under Settings → Security; then apply the MFA database rule only with an explicit go-ahead.
7. **Owner, tidying:** delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL` from Vercel and `apps/web/.env.example`; archive h-space-api; decide on rotating the legacy Supabase JWT secret (affects Orbit).
8. **Habits follow-up idea:** paused habits (`active = false`) aren't shown anywhere. A "Pause" action in `EditHabitDialog` and a Paused list would make that state usable.
9. **Carried over:** H-Vault step-up code and route rate limits; the independent H-Vault security audit (must cover `/api/vault`) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks (MCP was verified live on 2026-11-09, see that history entry; the open items are the owner decisions listed there); UI audit follow-ups; whether `apiError`'s 500 path should log only the error's name and SQLSTATE.

## Notes for the next session

- **Windows machine (this session):** `python` is the Microsoft Store stub, so edit files with the editor tools or `node`. `pnpm build:web` needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` here, or `next/font` can't fetch Google Fonts through TLS inspection. Same flag for `pnpm dev:web`.
- **Screenshots at phone width:** the Chrome extension's `resize_window` doesn't shrink a maximized window. A short Node script with `@playwright/test`'s `chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" })` and a 375px viewport works.
- **Checking signed-in UI without the owner's password:** a throwaway dev-only route that renders the page inside its own `QueryClientProvider` and swaps `habitsApi`'s functions for an in-memory fake works well. Delete it before committing.
- **Chrome:** five browsers are connected (three Windows, two macOS); "Browser 1" (Windows) was in use. The first `navigate` after creating a tab sometimes doesn't stick, so navigate twice and confirm the URL. Don't reuse the owner's tab: one navigation here landed in the tab where the owner was signing in.
- **Stashes:** `stash@{0}` ("local handoff notes 2026-11-09 (pre-pull)") and `stash@{1}` ("local handoff: MCP live snapshot 2026-11-09") are now covered by #141. Drop them only with the owner's OK.
- **Merged branches still on origin:** `docs/handoff-history-mcp-live`, `feat/habits-daily-checkin`, plus the older ones listed in the 2026-11-22 entry. Delete only with the owner's OK.
- Production logs: `vercel logs --project h-space --since 15m --level error --expand` from `apps/web`.
- `.claude/settings.json` denies `gh pr merge` and `psql` for the agent on purpose. Agents can't enter passwords.

## 2026-11-22 - Vault role tested, #140 open handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-22.
- **Spring exit: merged and deployed** (#126–#128, #130; plan in `docs/SPRING_EXIT_PLAN.md`, detail in `HANDOFF_HISTORY.md`). H-Space runs on Vercel + Supabase + Neon only. Sign-in is Supabase Auth with TOTP MFA and a second authenticator as the backup. H-Vault is served by `/api/vault` over Neon `hspace`. Nothing calls h-space-api any more. The MFA database rule migration `20261121120000_require_mfa_when_enrolled.sql` is **not applied**.
- **Neon outage (quota, not a code bug):** the Neon project `h-space-api` (`delicate-voice-81285481`, endpoint `ep-green-hill-b3jcgzby`, free plan) is over quota. Its compute has been suspended since 2026-11-19 12:04 UTC (re-checked 2026-11-22: still `idle`/suspended). Finance (Neon `luyra`) and H-Vault (Neon `hspace`) stay down until the quota resets on **2026-12-01** or the owner upgrades the plan.
- **H-Vault is down in production for a second reason: `VAULT_DATABASE_URL` is not set in Vercel production.** Every `GET /api/vault/keyset` logs `[vault] unavailable: VAULT_DATABASE_URL is not set or malformed` and answers 503 `VAULT_NOT_CONFIGURED` (production logs, 2026-11-22). The setting was never added after the Spring exit (focus item 2 below). The owner reported it as "can't decrypt the vault". The data is untouched in Neon `hspace`. Even with the setting, the vault stays down until Neon is back.
- **#137 merged and deployed** (`60e4a96`, `fix/vault-unavailable-message`; handoff #138, `71ae907`). It doesn't restore the vault. It fixes the misleading page:
  - **Before:** when the keyset failed to load, `/vault` still showed "Your vault is locked — enter your master password" with a disabled Unlock button and no error. That looked like a decryption failure.
  - **`VaultDashboard`:** a keyset error now shows before the locked state, with Try again. A 503 says "H-Vault is unavailable right now." and "Your saved accounts are safe and still encrypted."
  - **`useVault`:** no retries on a 503; the hooks expose `unavailable`.
  - **`lib/server/vault/http.ts`:** a Neon outage (402 quota, suspended compute, network) answers **503 `VAULT_DATABASE_UNAVAILABLE`** instead of a 500. It reuses `financeDatabaseUnavailableReason`. The log gets the reason only.
  - **Local checks:** `pnpm test` 226 files / 2,479 tests passed, lint 0 errors / 5 old warnings, `tsc` clean, `pnpm build:web` passed.
  - **Checked in production (2026-11-22, owner signed in):** `/vault` shows "H-Vault is unavailable right now. Your saved accounts are safe and still encrypted…" with no Unlock button. The logs show two `/api/vault/keyset` calls per visit (it used to be three).
- **The `vault_app` role SQL is tested, locally only (2026-11-22).** The plan's grants (`docs/SPRING_EXIT_PLAN.md`) were run on a throwaway Postgres 17 in Docker. Its tables came from h-space-api's migrations: `hub-api/.../hub-migration/V1__vault.sql` and `audit_logs`/`users` from `security-api/.../V1__baseline.sql`. The real `lib/server/vault/service.ts` then ran through Neon's driver behind the local Neon HTTP proxy (`VAULT_LOCAL_NEON_PROXY`), with synthetic users and envelopes. **5/5 passed:**
  - **Connection:** `current_user` was `vault_app`, with no superuser, create-role, create-db or bypass-RLS rights.
  - **Full flow:** keyset create and replace, item create, list, update and delete, stale-version 409s, duplicate-setup and add-before-setup 409s, reset.
  - **Isolation:** user B can't list, update or delete user A's item, and A's item is unchanged.
  - **Foreign key:** the `users` check still works with no grant on `users` (23503 for an unknown user).
  - **Refusals:** reading `users`, other tables or `audit_logs`, changing or deleting audit rows, and DDL (create, alter, truncate, create role) all get 42501.
  - **Audit log:** one row per action, counts match, and no `v2.` text in `details`.
  - **Not covered:** Neon itself (`\password`, `neon_superuser` behaviour) and whether the owner's id is still in Neon's `users` table. Containers and the test password were deleted afterwards; nothing touched Neon or production.
- **Finance outage messaging is merged and deployed:** #132 and #134 (503 `FINANCE_DATABASE_UNAVAILABLE`, matching Neon's 402 quota error) and #136 (`8d194f4`, finance reads don't retry a 503). All three are checked in production. **#136 checked on 2026-11-22, owner signed in:** `/finance` shows "Finance overview unavailable … (503 FINANCE_DATABASE_UNAVAILABLE). Your data is safe; try again later.", and **Try again** sends exactly one `/api/finance/overview` request (503) with no retries.
- **PR #140 open: `fix/finance-exchange-rate-log`.** The same production check showed the overview's log holding the whole `NeonDbError` (Neon's JSON body and a stack). It came from `console.error("[finance] cached exchange rate lookup failed", error)` in `lib/server/finance/services/finance-exchange-rate-service.ts`.
  - **Fix:** a new `describeDatabaseError` in `lib/server/finance/http.ts` returns the unavailable reason, or the error's name and SQLSTATE, never the message. It's used at that line and the file's two other database logs (stored-rate fallback, cache write). The live-rate fetch log is unchanged.
  - **Tests:** a new `finance-exchange-rate-service.test.ts` fails 3/3 on the old code and passes with the fix.
  - **Local checks:** `pnpm test` 227 files / 2,484 tests, lint 0 errors / 5 old warnings, `tsc` clean, `pnpm build:web` passed. Not yet checked in production.
  - **Left alone on purpose:** `apiError`'s `console.error(error)` for unexpected 500s, so query bugs stay debuggable (see carried-over item).
- **Test account (kept by the owner):** `hspace-e2e-c011d2@example.com` in live Supabase, now empty. Its password is not in the repo. How to run the signed-in journey: the header of `apps/web/tests/e2e/signed-in-journey.e2e.ts`.

## Current focus

1. **Owner: Neon decision.** Either wait for the 2026-12-01 reset or upgrade the `h-space-api` Neon project now. Finance and H-Vault depend on it. The Spring container's pool on the VPS kept the database awake 24/7 and used up the free quota; the owner no longer uses the VPS (2026-11-22), and Neon has shown no activity since its 2026-11-19 suspension. If anything wakes it again, look for a leftover Spring connection first. Don't point Finance at the old `luyra` Neon project as a stopgap: it's the frozen 2026-11-04 archive and the working copy has diverged. Once Neon is back, open `/finance` to confirm the data loads.
2. **To bring H-Vault back (after Neon, needs owner approval):**
   1. Create the least-privilege `vault_app` role on Neon `hspace` with SQL as the database owner: `create role vault_app login;`, then `\password vault_app` in the owner's own `psql`, then the grants in `docs/SPRING_EXIT_PLAN.md`. Don't use Neon's "New role" button, which adds `neon_superuser`. Keep the password out of this chat, the repo and the SQL Editor's history.
   2. Check the grants and `pg_has_role('vault_app', 'neon_superuser', 'member') = false`.
   3. Repeat the local role test on a Neon branch.
   4. Set `VAULT_DATABASE_URL` (the role's pooled string, Sensitive, Production) in Vercel and redeploy.
   5. Unlock `/vault` in production.
   6. Copy any Spring-only `inbox_items` into `kori_inbox_items`.
3. **Owner, Supabase dashboard (project-wide, shared with Orbit):** Google provider with the same client ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; `{{ .Token }}` in the Magic link template; `https://hengo.henheang.site/reset-password` (and preview origins) in the redirect URLs. Until then, only password sign-in works.
4. **Owner:** enroll an authenticator **and a backup** under Settings → Security (production sign-in works). Then try email-code sign-in and the reset-email link by hand.
5. **Owner, Vercel and `apps/web/.env.example` (tidying):** delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL`. Nothing reads them since #130.
6. **Owner:** archive h-space-api, and decide on rotating the legacy Supabase JWT secret (affects Orbit). The VPS is no longer in use (owner, 2026-11-22).
7. **MFA database rule:** apply `20261121120000_require_mfa_when_enrolled.sql` only with the owner's go-ahead, after the owner's authenticators are enrolled. Then check the app and the MCP connector with MFA on (connector tokens may be `aal1`).
8. **Owner:** review and merge #140 (`! gh pr merge 140 --merge`). After it deploys, the next `/finance` visit while Neon is down should log `[finance] cached exchange rate lookup failed: database unavailable (Neon compute quota or endpoint state)`, a single line.
9. **Carried over:** the H-Vault step-up code and route rate limits; the independent H-Vault security audit (must cover `/api/vault`) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups; decide whether `apiError`'s 500 path (`lib/server/finance/http.ts`) should also log only the error's name and SQLSTATE.

## Notes for the next session

- Neon project `delicate-voice-81285481`, branch `br-plain-base-b3wzrtye`, endpoint `ep-green-hill-b3jcgzby`: suspended by quota until 2026-12-01. The Neon MCP reads endpoint state (`get_postgres_endpoint`) without waking it.
- Production logs: `vercel logs --project h-space --since 15m --level error --expand` from `apps/web` (the folder isn't `vercel link`ed, so `--project` is needed). The vault's "not configured" line is logged at `warn`, so search without `--level error` (e.g. `--since 48h --expand | grep -i vault`). Deployments: `vercel ls`.
- `.claude/settings.json` denies `gh pr merge` and `psql` on purpose. The owner merges; `! gh pr merge <n> --merge` worked on 2026-11-22 when three browser merges didn't register. Database tests run as scripts the owner executes, or in Docker.
- **Vault role test, to repeat on a Neon branch:** h-space-api is checked out at `~/Documents/h-space-api` for the DDL. Vitest won't apply `vi.mock("server-only")` to a test file outside `apps/web`, so the test file has to sit inside `apps/web` for the run and be deleted afterwards. Docker Desktop isn't running by default (`open -a Docker`).
- Agents can't enter passwords. For a signed-in browser check, the owner signs in in the Claude tab group's tab.
- **Two Chrome browsers are connected to Claude** ("Browser 1" and "Browser 2", both macOS). The owner signs in to H-Space in **Browser 2**. The session started on Browser 1, which showed only the login page, so pick Browser 2 with `select_browser` before a signed-in check.
- Merged branches still exist locally and on origin: `fix/finance-db-unavailable-503`, `docs/handoff-finance-503`, `fix/finance-neon-402-quota`, `fix/finance-skip-retry-503` (delete only with the owner's OK). `test/e2e-integration` is obsolete.

## 2026-11-21 - Finance skip-retry PR open handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-21 (evening).
- **Spring exit: merged and deployed** (#126–#128, #130; plan in `docs/SPRING_EXIT_PLAN.md`, detail in `HANDOFF_HISTORY.md`). H-Space runs on Vercel + Supabase + Neon only. Sign-in is Supabase Auth with TOTP MFA and a second authenticator as the backup. H-Vault is served by `/api/vault` over Neon `hspace`. Nothing calls h-space-api any more. The MFA database rule migration `20261121120000_require_mfa_when_enrolled.sql` is **not applied**.
- **Finance outage (Neon quota, not a code bug):** the Neon project `h-space-api` (`delicate-voice-81285481`, endpoint `ep-green-hill-b3jcgzby`, free plan) is over quota. Its compute has been suspended since 2026-11-19 12:04 UTC. Every finance query gets `NeonDbError: Server error (HTTP status 402): … "Your account or project has exceeded the quota. Upgrade your plan to increase limits."` (production log, 2026-11-21). Finance (Neon `luyra`) and H-Vault (Neon `hspace`) stay down until the quota resets on **2026-12-01** or the owner upgrades the plan.
- **Finance now reports the outage clearly (merged and deployed):**
  - **#132** (`8eb8f78`): `apiError` in `lib/server/finance/http.ts` answers **503 `FINANCE_DATABASE_UNAVAILABLE`** when Neon can't be reached. The overview says "Finance is unavailable right now … Your data is safe; try again later." The server log gets a one-line reason, never the database message. Query bugs stay 500.
  - **#134** (`351574c`): #132's matcher missed the real error (it expected 429/5xx and "compute time quota"). It now also matches HTTP **402** and "exceeded the quota", with a test using the exact production error.
  - **#133**: handoff only.
  - **Checked in production, signed in (owner signed in to the Claude Chrome tab):** `/api/finance/overview?month=2026-11` returns 503 and the page shows the new message. Local checks on #134: `pnpm test` 226 files / 2,472 tests, lint 0 errors / 5 old warnings, `tsc` clean.
- **PR open: finance reads skip retries on a 503** (`fix/finance-skip-retry-503`). `shouldRetryFinanceQuery` in `lib/query/finance-queries.ts` is on every finance query: no retry for a 503, React Query's default 3 retries otherwise. The "Finance is unavailable" message now shows after one request instead of about 8–15 s of skeleton. Locally: `pnpm test` 226 files / 2,475 tests, lint 0 errors / 5 old warnings, `tsc` clean. `pnpm build` not run. Not yet checked in production.
- **Test account (kept by the owner):** `hspace-e2e-c011d2@example.com` in live Supabase, now empty. Its password is not in the repo. How to run the signed-in journey: the header of `apps/web/tests/e2e/signed-in-journey.e2e.ts`.

## Current focus

1. **Owner: Neon decision.** Either wait for the 2026-12-01 reset or upgrade the `h-space-api` Neon project now. Finance and H-Vault depend on it. **Stop the Spring container on the VPS before upgrading** — its pool kept the database awake 24/7, which used up the free quota and would keep billing on a paid plan. Don't point Finance at the old `luyra` Neon project as a stopgap: it's the frozen 2026-11-04 archive and the working copy has diverged. Once Neon is back, open `/finance` to confirm the data loads.
2. **Owner, Supabase dashboard (project-wide, shared with Orbit):** Google provider with the same client ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; `{{ .Token }}` in the Magic link template; `https://hengo.henheang.site/reset-password` (and preview origins) in the redirect URLs. Until then, only password sign-in works.
3. **Owner:** enroll an authenticator **and a backup** under Settings → Security (production sign-in works). Then try email-code sign-in and the reset-email link by hand.
4. **Owner, Vercel and `apps/web/.env.example` (tidying):** delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL`. Nothing reads them since #130.
5. **Owner, before 2026-12-01:** stop the Spring container on the VPS, then shut the VPS down and archive h-space-api. Decide on rotating the legacy Supabase JWT secret (affects Orbit).
6. **After Neon is back (needs owner approval):** create the least-privilege `vault_app` role (SQL in the plan), set `VAULT_DATABASE_URL` in Vercel, run the vault on a Neon branch, then unlock in production. Copy any Spring-only `inbox_items` into `kori_inbox_items`.
7. **MFA database rule:** apply `20261121120000_require_mfa_when_enrolled.sql` only with the owner's go-ahead, after the owner's authenticators are enrolled. Then check the app and the MCP connector with MFA on (connector tokens may be `aal1`).
8. **Owner:** review and merge the skip-retries-on-503 PR, then open `/finance` while Neon is still down to see the message appear at once.
9. **Carried over:** the H-Vault step-up code and route rate limits; the independent H-Vault security audit (must cover `/api/vault`) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups.

## Notes for the next session

- Neon project `delicate-voice-81285481`, branch `br-plain-base-b3wzrtye`, endpoint `ep-green-hill-b3jcgzby`: suspended by quota until 2026-12-01. The Neon MCP reads endpoint state (`get_postgres_endpoint`) without waking it.
- Production logs: `vercel logs --project h-space --since 15m --level error --expand` from `apps/web` (the folder isn't `vercel link`ed, so `--project` is needed). Deployments: `vercel ls`.
- `.claude/settings.json` denies `gh pr merge` and `psql` on purpose. The owner merges, and database tests run as scripts the owner executes or in Docker.
- Agents can't enter passwords. For a signed-in browser check, the owner signs in in the Claude tab group's tab.
- Merged branches still exist locally and on origin: `fix/finance-db-unavailable-503`, `docs/handoff-finance-503`, `fix/finance-neon-402-quota` (delete only with the owner's OK). `test/e2e-integration` is obsolete.

## 2026-11-21 - Finance 503 live in production handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-21 (evening).
- **Spring exit: merged and deployed** (#126–#128, #130; plan in `docs/SPRING_EXIT_PLAN.md`, detail in `HANDOFF_HISTORY.md`). H-Space runs on Vercel + Supabase + Neon only. Sign-in is Supabase Auth with TOTP MFA and a second authenticator as the backup. H-Vault is served by `/api/vault` over Neon `hspace`. Nothing calls h-space-api any more. The MFA database rule migration `20261121120000_require_mfa_when_enrolled.sql` is **not applied**.
- **Finance outage (Neon quota, not a code bug):** the Neon project `h-space-api` (`delicate-voice-81285481`, endpoint `ep-green-hill-b3jcgzby`, free plan) is over quota. Its compute has been suspended since 2026-11-19 12:04 UTC. Every finance query gets `NeonDbError: Server error (HTTP status 402): … "Your account or project has exceeded the quota. Upgrade your plan to increase limits."` (production log, 2026-11-21). Finance (Neon `luyra`) and H-Vault (Neon `hspace`) stay down until the quota resets on **2026-12-01** or the owner upgrades the plan.
- **Finance now reports the outage clearly (merged and deployed):**
  - **#132** (`8eb8f78`): `apiError` in `lib/server/finance/http.ts` answers **503 `FINANCE_DATABASE_UNAVAILABLE`** when Neon can't be reached. The overview says "Finance is unavailable right now … Your data is safe; try again later." The server log gets a one-line reason, never the database message. Query bugs stay 500.
  - **#134** (`351574c`): #132's matcher missed the real error (it expected 429/5xx and "compute time quota"). It now also matches HTTP **402** and "exceeded the quota", with a test using the exact production error.
  - **#133**: handoff only.
  - **Checked in production, signed in (owner signed in to the Claude Chrome tab):** `/api/finance/overview?month=2026-11` returns 503 and the page shows the new message. Local checks on #134: `pnpm test` 226 files / 2,472 tests, lint 0 errors / 5 old warnings, `tsc` clean.
- **Known nit:** on a 503 the overview still retries 4 times (about 15 s of skeleton) before showing the message. Not changed yet. It could skip retries on 503.
- **Test account (kept by the owner):** `hspace-e2e-c011d2@example.com` in live Supabase, now empty. Its password is not in the repo. How to run the signed-in journey: the header of `apps/web/tests/e2e/signed-in-journey.e2e.ts`.

## Current focus

1. **Owner: Neon decision.** Either wait for the 2026-12-01 reset or upgrade the `h-space-api` Neon project now. Finance and H-Vault depend on it. **Stop the Spring container on the VPS before upgrading** — its pool kept the database awake 24/7, which used up the free quota and would keep billing on a paid plan. Don't point Finance at the old `luyra` Neon project as a stopgap: it's the frozen 2026-11-04 archive and the working copy has diverged. Once Neon is back, open `/finance` to confirm the data loads.
2. **Owner, Supabase dashboard (project-wide, shared with Orbit):** Google provider with the same client ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; `{{ .Token }}` in the Magic link template; `https://hengo.henheang.site/reset-password` (and preview origins) in the redirect URLs. Until then, only password sign-in works.
3. **Owner:** enroll an authenticator **and a backup** under Settings → Security (production sign-in works). Then try email-code sign-in and the reset-email link by hand.
4. **Owner, Vercel and `apps/web/.env.example` (tidying):** delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL`. Nothing reads them since #130.
5. **Owner, before 2026-12-01:** stop the Spring container on the VPS, then shut the VPS down and archive h-space-api. Decide on rotating the legacy Supabase JWT secret (affects Orbit).
6. **After Neon is back (needs owner approval):** create the least-privilege `vault_app` role (SQL in the plan), set `VAULT_DATABASE_URL` in Vercel, run the vault on a Neon branch, then unlock in production. Copy any Spring-only `inbox_items` into `kori_inbox_items`.
7. **MFA database rule:** apply `20261121120000_require_mfa_when_enrolled.sql` only with the owner's go-ahead, after the owner's authenticators are enrolled. Then check the app and the MCP connector with MFA on (connector tokens may be `aal1`).
8. **Optional:** skip finance query retries on a 503 (the nit above).
9. **Carried over:** the H-Vault step-up code and route rate limits; the independent H-Vault security audit (must cover `/api/vault`) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups.

## Notes for the next session

- Neon project `delicate-voice-81285481`, branch `br-plain-base-b3wzrtye`, endpoint `ep-green-hill-b3jcgzby`: suspended by quota until 2026-12-01. The Neon MCP reads endpoint state (`get_postgres_endpoint`) without waking it.
- Production logs: `vercel logs --project h-space --since 15m --level error --expand` from `apps/web` (the folder isn't `vercel link`ed, so `--project` is needed). Deployments: `vercel ls`.
- `.claude/settings.json` denies `gh pr merge` and `psql` on purpose. The owner merges, and database tests run as scripts the owner executes or in Docker.
- Agents can't enter passwords. For a signed-in browser check, the owner signs in in the Claude tab group's tab.
- Merged branches still exist locally and on origin: `fix/finance-db-unavailable-503`, `docs/handoff-finance-503`, `fix/finance-neon-402-quota` (delete only with the owner's OK). `test/e2e-integration` is obsolete.

## 2026-11-21 - Finance 500 diagnosed, #132 open handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-21 (evening).
- **Spring exit: merged and deployed** (#126–#128, #130; plan in `docs/SPRING_EXIT_PLAN.md`, full detail in the previous `HANDOFF_HISTORY.md` entry). H-Space runs on Vercel + Supabase + Neon only. Sign-in is Supabase Auth with TOTP MFA and a second authenticator as the backup. H-Vault is served by `/api/vault` over Neon `hspace`. Nothing calls h-space-api any more. The MFA database rule migration `20261121120000_require_mfa_when_enrolled.sql` is **not applied**.
- **Finance outage, diagnosed (not a code bug):** `GET /api/finance/overview?month=2026-11` returns **500** in production. The Neon compute (project `h-space-api` / `delicate-voice-81285481`, endpoint `ep-green-hill-b3jcgzby`) has been suspended since 2026-11-19 12:04 UTC. The project is on the free plan and has used about 110 CU-hours this period. The route signs the caller in and resolves the finance link, then the first Neon query fails. Finance (Neon `luyra`) and H-Vault (Neon `hspace`) stay down until the quota resets on **2026-12-01** or the owner upgrades the Neon plan.
- **PR #132 open** (`fix/finance-db-unavailable-503`, commit `87df0db`): finance routes now answer **503 `FINANCE_DATABASE_UNAVAILABLE`** instead of a generic 500 when Neon can't be reached. That covers a network failure, Neon HTTP 5xx or 429, a compute-quota or disabled/suspended-endpoint message, and SQLSTATE classes 08, 53 and 57P (`lib/server/finance/http.ts`, `financeDatabaseUnavailableReason`). The server log gets a one-line reason, never the database message. Query bugs stay 500. On a 503 the overview says "Finance is unavailable right now … Your data is safe" (`components/finance/finance-overview.tsx`). New tests are in `lib/server/finance/http.test.ts`. Locally: `pnpm test` 226 files / 2,469 tests, lint 0 errors / 5 old warnings, `tsc` clean, `pnpm build:web` passed. CI was not yet seen. **Not verified:** the exact wording and HTTP status of Neon's quota error. Anything unmatched still answers 500. This PR does not bring Finance back.
- **Production sign-in still unchecked by an agent:** in the Claude Chrome tab, `/finance` redirects to `/login?next=/finance`. The tab has no `koriai-auth` session and no Supabase auth request was ever made from it. It only holds old pre-Supabase localStorage keys (`token`, `refreshToken`, `userId`, `userEmail`), which nothing reads. Chrome autofills a saved password that may be the Spring-era one.
- **Test account (kept by the owner):** `hspace-e2e-c011d2@example.com` in live Supabase, now empty. Its password is not in the repo. How to run the signed-in journey: the header of `apps/web/tests/e2e/signed-in-journey.e2e.ts`.

## Current focus

1. **Owner: review and merge #132** (`! gh pr merge 132 --merge`). After the deploy, `/api/finance/overview` should answer 503 `FINANCE_DATABASE_UNAVAILABLE` while Neon is suspended. If it still answers 500, read the Vercel log line. An unmatched Neon error shows up there as `console.error`, so the matcher can be widened.
2. **Owner: Neon decision.** Either wait for the 2026-12-01 reset or upgrade the `h-space-api` Neon project now. Finance and H-Vault depend on it.
3. **Owner, Supabase dashboard (project-wide, shared with Orbit):** Google provider with the same client ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; `{{ .Token }}` in the Magic link template; `https://hengo.henheang.site/reset-password` (and preview origins) in the redirect URLs. Until then, only password sign-in works.
4. **Owner:** sign in to production. Use "Forgot password" or an email code if the saved password is the Spring one. Enroll an authenticator **and a backup** under Settings → Security. Then try email-code sign-in and the reset-email link by hand.
5. **Owner, Vercel and `apps/web/.env.example` (tidying):** delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL`. Nothing reads them since #130.
6. **Owner, before 2026-12-01:** stop the Spring container on the VPS, then shut the VPS down and archive h-space-api. Decide on rotating the legacy Supabase JWT secret (affects Orbit).
7. **After Neon is back (needs owner approval):** create the least-privilege `vault_app` role (SQL in the plan), set `VAULT_DATABASE_URL` in Vercel, run the vault on a Neon branch, then unlock in production. Copy any Spring-only `inbox_items` into `kori_inbox_items`. Re-check `/finance` signed in.
8. **MFA database rule:** apply `20261121120000_require_mfa_when_enrolled.sql` only with the owner's go-ahead, after the owner's authenticators are enrolled. Then check the app and the MCP connector with MFA on (connector tokens may be `aal1`).
9. **Carried over:** the H-Vault step-up code and route rate limits; the independent H-Vault security audit (must cover `/api/vault`) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups.

## Notes for the next session

- Neon project `delicate-voice-81285481`, branch `br-plain-base-b3wzrtye`, endpoint `ep-green-hill-b3jcgzby`: suspended by quota until 2026-12-01. The Neon MCP can read endpoint state (`get_postgres_endpoint`) without waking it.
- `.claude/settings.json` denies `gh pr merge` and `psql` on purpose. The owner merges, and database tests run as scripts the owner executes or in Docker.
- Agents can't sign in to production for the owner (no password entry). For a signed-in browser check, the owner signs in in the Claude tab group's tab first.
- The local branch `test/e2e-integration` is obsolete. GitHub Actions runs again.

## 2026-11-21 - Spring exit merged (#126–#130) handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-21.
- **Spring exit, merged and deployed** (plan: `docs/SPRING_EXIT_PLAN.md`). The owner retired h-space-api (Spring) and its VPS after the Neon free-plan compute ran out on 2026-11-19 (Spring's pool kept the database awake 24/7; Neon is suspended until **2026-12-01**). H-Space now runs on Vercel + Supabase + Neon only.
  - **#126**, sign-in on **Supabase Auth**: password, email code (no self sign-up; `/register` is an invite-only notice), Google ID token with nonce, TOTP MFA. The token bridge is gone. Same user ids, so all Supabase data stays linked. Also carries the **MFA database rule** migration `20261121120000_require_mfa_when_enrolled.sql`, **not applied**.
  - **#127**, **second authenticator** instead of backup codes: device list, named backup, remove a lost device with another device's code, and a device picker at sign-in and `/reset-password`.
  - **#128**, **H-Vault over `/api/vault`**: Vercel routes over the existing Neon `hspace` vault tables, with no ciphertext moved. An `aal2` + verified-factor gate on every call, strict v2-only schemas, versioned writes, and audit rows in the same statement. Also: refusals aren't retried any more (the vault showed an empty page for about 7 s before "turn on two-step verification"), a dev-only `VAULT_LOCAL_NEON_PROXY`, and the signed-in Playwright journey.
  - Plus a formatting-only commit for 10 files that were unformatted on `main` and failed CI's `prettier --check` on every PR.
  - **#130**, **step 4 cleanup (code)**: removed the Spring HTTP clients (`auth-http.ts`, `hspace-http.ts`), Ask Hengo's Spring inbox search, the Spring inbox store and `isSpringInboxEnabled` (the inbox always uses `kori_inbox_items` now), the inbox-reminder guard, and the h-space-api origins in the CSP. Nothing in H-Space calls h-space-api any more.
- **Production, checked after the deploys:** `/login` 200, `/register` shows the invite-only page, `/api/vault/items` 401 without a token, and (after #130) `connect-src` is `'self'`, Supabase, Google sign-in, OpenAI and Open-Meteo only. Nobody has signed in to production yet. H-Vault answers 503 and `/finance` is down until Neon is back and `VAULT_DATABASE_URL` is set.
- **Verification:** CI green on all three PRs (Lint & Format, Test, Build Verification, Quality Gate, Vercel). Locally: 228 test files / 2,470 tests, lint 0 errors / 5 old warnings, `pnpm build:web`. **Signed-in Chrome run** (`apps/web/tests/e2e/signed-in-journey.e2e.ts`, real Supabase Auth, throwaway vault database behind Neon's local HTTP proxy): **6/6 passed**. It covered signed-out pages, password sign-in, seeded data, the vault refusing before MFA, enrolling an authenticator plus a backup, the device picker and the half-signed-in gate, the full vault flow (only `v2.` ciphertext stored, id-only audit rows, nothing readable sent), and removing a lost device with the backup.
- **Test account (kept by the owner):** `hspace-e2e-c011d2@example.com` in live Supabase, created by SQL at the owner's request, now empty. Its password is not in the repo; the owner keeps it. How to run the journey: the header of the spec file.

## Current focus

1. **Owner, now, Supabase dashboard (project-wide, shared with Orbit):** Google provider with the same client ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; `{{ .Token }}` in the Magic link template; `https://hengo.henheang.site/reset-password` (and preview origins) in the redirect URLs. Until then, only password sign-in works.
2. **Owner, Vercel and `apps/web/.env.example` (tidying):** delete `NEXT_PUBLIC_DATA_SOURCE_INBOX`, `NEXT_PUBLIC_AUTH_API_URL` and `NEXT_PUBLIC_HSPACE_API_URL`. Nothing reads them since #130. Agents can't read `.env.example`, so that one is by hand.
3. **Owner:** sign in to production. Use "Forgot password" or an email code if a password changed in Spring. Enroll an authenticator **and a backup** under Settings → Security. Then try email-code sign-in and the reset-email link by hand (not automated).
4. **Owner, before 2026-12-01:** stop the Spring container on the VPS.
5. **After 2026-12-01 (needs owner approval):** create the least-privilege `vault_app` Neon role (SQL in the plan), set `VAULT_DATABASE_URL` in Vercel, run the vault on a Neon branch, then unlock in production (proves the user id still matches the envelopes). Copy any Spring-only `inbox_items` into `kori_inbox_items`.
6. **MFA database rule:** apply `20261121120000_require_mfa_when_enrolled.sql` only with the owner's go-ahead, after the owner's authenticators are enrolled. Then check the app and the MCP connector with MFA on (connector tokens may be `aal1`).
7. **Step 4 cleanup: code merged (#130).** Owner part: shut down the VPS (nothing depends on it; the inbox copy in item 5 reads Spring's data from Neon), archive h-space-api, and decide on rotating the legacy Supabase JWT secret (affects Orbit).
8. **Carried over:** the H-Vault step-up code and route rate limits (known gaps in the plan); the independent H-Vault security audit (must now cover `/api/vault`) and restore drill; Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups.

## Notes for the next session

- Neon project `delicate-voice-81285481`, branch `br-plain-base-b3wzrtye`, endpoint `ep-green-hill-b3jcgzby`: suspended by quota until 2026-12-01.
- `.claude/settings.json` denies `gh pr merge` and `psql` on purpose. The owner merges (`! gh pr merge <n> --merge` worked when the browser merge didn't take), and database tests run as scripts the owner executes or in Docker.
- The local branch `test/e2e-integration` (a merge of #126–#128, never pushed) is obsolete.
- GitHub Actions runs again (it was billing-locked on 2026-11-09).

## 2026-11-21 - Spring exit: building #126–#128 (pre-merge) handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-21.
- **Production outage (since 2026-11-19 12:04 UTC):** the Neon project `h-space-api` (free plan) ran out of monthly compute (~110 CU-hours), and Neon suspended it until **2026-12-01**. Spring's connection pool kept the database awake 24/7. With no database, h-space-api's sign-in and refresh fail (`HikariPool … total=0`), so nobody can sign in. H-Vault, the Spring inbox and `/finance` (Neon `luyra`, same project) are down too. Vercel and the frontend are fine.
- **Owner decision:** retire h-space-api (Spring) and its VPS, and run on Vercel + Supabase + Neon only. Plan: `docs/SPRING_EXIT_PLAN.md`. H-Vault stays in Neon `hspace` and moves behind a Vercel route (step 3), so no ciphertext moves.
- **Checkout:** branch `feature/supabase-auth` from `origin/main` (`16893db`). **Not committed or pushed.** The owner's uncommitted `second-brain/` changes and the untracked `test-results/` came along; they aren't part of this work, so stage explicit paths only.
- **This session, step 1: sign-in moved to Supabase Auth** (frontend only; no database, Vercel or env change):
  - `lib/supabase.ts`: supabase-js owns the session again (`koriai-auth`, auto-refresh, `detectSessionInUrl`). The bridge `accessToken` option is gone.
  - `lib/auth-store.ts`: synchronous reads of that session. `needsMfa` makes an `aal1` session of an account with a verified authenticator count as signed out. `clearAuth` signs out this session only (`scope: "local"`) and always clears local state.
  - `lib/api/auth.ts`: password, email code (`shouldCreateUser: false`; the "no account" answer is swallowed so the form doesn't reveal who has one), Google ID token **with nonce**, `verifyMfa(factorId)`, `pendingMfa`, reset password.
  - `lib/api/mfa.ts` + `/settings/security`: Supabase TOTP (status / enroll / enable / disable with a code). No backup codes.
  - `/login`: email only (no username). It resumes a half-finished MFA sign-in, and cancelling signs out. `/register` is now an invite-only notice. `/reset-password` works with a Supabase recovery link, asking for the code first if MFA is on. `/verify-email` and `/unlock-account` redirect to `/login`.
  - Removed: invites (UI, hook, API), `token-link-action`, the unused `MfaChallenge`, `lib/username.ts`. `hspace-http.ts` now refuses every call with 503 without sending anything (H-Vault shows its error until step 3). `ai-client.ts` no longer sends the Spring token.
  - Docs: `AGENTS.md`, `apps/web/AGENTS.md` (auth section + env), `lib/mcp-consent.ts` comment.
- **Verification (local):** `tsc` clean; `pnpm test` 221 files / 2,400 tests passed (rewritten: `auth-store`, `auth`, `mfa`, `hspace-http` tests; updated Google button test); `pnpm lint` 0 errors / 5 old warnings; `pnpm build:web` passed (`NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); `next start` smoke: `/login` `/register` `/forgot-password` `/reset-password` `/home` 200, `/verify-email` `/unlock-account` 307 → `/login`. **Not done:** a real sign-in against Supabase (password, email code, Google, MFA enroll/verify, reset link) and a mobile visual check. Those need the dashboard settings below and the owner's account.

## Current focus

1. **Owner, before merging step 1:** Supabase dashboard settings from `docs/SPRING_EXIT_PLAN.md`: Google provider client ID, the Magic link template with `{{ .Token }}`, a redirect URL for `/reset-password`, and TOTP MFA on. Then try every sign-in path on a preview deployment. If you changed your password in Spring after the import, use "Forgot password" or an email code.
2. **Owner, before 2026-12-01:** stop the Spring container on the VPS so it can't use up December's Neon compute.
3. **MFA in the database: written and tested, not applied.** `20261121120000_require_mfa_when_enrolled.sql` (restrictive `aal2`-when-enrolled policy on every RLS table in `public`, Orbit's included, as the owner decided). The local test script passed 16/16. Apply only with the owner's go-ahead, after #126 merges and MFA is enrolled; then check the MCP connector with MFA on.
4. **Second authenticator (instead of backup codes): built on `feature/backup-authenticator`, stacked on #126.** `/settings/security` lists linked devices, adds a named backup (QR → confirm) and removes one with a code from any linked device, so a lost phone can be removed with the backup. Removing the last one turns MFA off. Sign-in and `/reset-password` show a device picker when there are two or more devices. The backup-code rule in `AGENTS.md` now says "second authenticator". Not tried against real Supabase yet.
5. **Step 2:** unset `NEXT_PUBLIC_DATA_SOURCE_INBOX` in Vercel. After Neon is back, copy any Spring-only `inbox_items` into `kori_inbox_items` (needs approval).
6. **Step 3, H-Vault over Neon: built on `feature/vault-route-neon` (stacked on #126), not run against a database yet.** Routes `app/api/vault/*`, gate/schemas/SQL in `lib/server/vault/*`, browser transport `lib/api/vault-http.ts`. Same contract as hub-api, plus an `aal2` + verified-factor check on every call. 226 test files / 2,455 tests, lint, build and a `next start` smoke check (all routes 401 without a token) pass. Before turning it on, after Neon is back (see `docs/SPRING_EXIT_PLAN.md` "Step 3 status"): a least-privilege `vault_app` role (needs approval), `VAULT_DATABASE_URL` in Vercel, a real run on a Neon branch, then unlock on the preview to confirm the items decrypt (which proves the user id still matches).
7. **Step 4 cleanup** and the legacy JWT-secret rotation decision (affects Orbit).
8. **Carried over:** PR #124 (Notes retirement) was merged to `main` as `16893db`. Finance D–F follow-ups (`apps/web/docs/finance-redesign.md` §7); MCP live checks; UI audit follow-ups; independent H-Vault security audit and restore drill.

## Notes for the next session

- Neon project: `delicate-voice-81285481`, branch `br-plain-base-b3wzrtye`, endpoint `ep-green-hill-b3jcgzby` (suspended by quota; resets 2026-12-01).
- The Supabase project is shared with Orbit: dashboard auth settings are project-wide.
- Playwright and GitHub Actions notes from 2026-11-10 still apply (see `HANDOFF_HISTORY.md`).

## 2026-11-10 - Notes retirement handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-10.
- **Checkout:** branch `feature/retire-notes` from `main` at `3dd2a57`, pushed; **PR #124** open, not merged. It now also contains #125 (`fix/stale-e2e-specs`, the e2e setup fix), merged in because #125 could not be merged to `main` first; merging #124 lands both. The owner's own uncommitted `second-brain/` changes (`H-Space.md`, `.gitignore`, `.obsidian/graph.json`) and `test-results/` came along on the branch; they are not part of this work — stage explicit paths only.
- **This session: Notes retired behind one switch** (the owner's notes moved to Obsidian). `NEXT_PUBLIC_FEATURE_NOTES` (`isNotesEnabled()`, `apps/web/lib/feature-flags.ts`) is **off unless `"true"`**. Off:
  - Nav (`lib/navigation.ts`): the `memory` workspace is **Memory** (Memories · Timeline, lands on `/ask-hengo/memories`); the Notes item is out of the registry, so no sidebar/rail/tab/More/Quick Switcher entry. Mobile bottom bar back to **Home · Plan · Learn · Finance · More** (More leads with Memory, Growth, Settings).
  - Routes: `/notes` and `/notes/*` → **HTTP 307 to `/inbox`** (`next.config.ts` `redirects()`), with `app/(main)/notes/layout.tsx` as a server-side backstop so the pages never mount.
  - Inbox: "Convert to note" hidden (task/journal stay). Quick capture = Home "Quick capture" and Inbox "Quick capture" (same `QuickCaptureDialog`); `NotesCaptureButton` only lives on the Notes page, kept for flag-on.
  - AI: Ask Hengo's workspace search skips `kori_notes` (`retrieveMemoryContext(..., { includeNotes })`, route passes the flag) and its copy no longer claims to search notes; the six MCP project-knowledge tools aren't registered and the server instructions say no notes are reachable.
  - Learning Hub's "Software Engineering → Open notes" link removed.
  - **Untouched:** `kori_notes` / `kori_note_projects` (rows, RLS, `ai_access` / `ai_can_edit`), all Notes code, migrations. No DB, Vercel or env change was made.
- **Turn Notes back on:** set `NEXT_PUBLIC_FEATURE_NOTES=true` in Vercel (+ `.env.local`) and redeploy — it's inlined at build time. Verified locally: a build with the flag on serves `/notes`, `/notes/new`, `/notes/<slug>` with 200.
- **Data:** the owner asked for the OLV/SQL Learning/QA notes to be deleted, a verified JSON backup of the 12 owner notes was written outside the repo on the owner's machine, and then the owner **cancelled the delete — nothing was deleted**. The two tables hold 13 notes / 4 projects (that's all rows).
- **Verification (local):** `pnpm lint` 0 errors / 5 warnings (pre-existing files); `pnpm test` 224 files, 2,416 tests passed (new: `app/(main)/notes/layout.test.ts`, `components/inbox/InboxItemCard.test.tsx`, `lib/server/memory-retrieval.test.ts`; nav/shell/MCP tests cover flag off and on); `tsc` clean; `pnpm build:web` passed (needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); production server: `/notes*` → 307 `/inbox`, `/inbox` `/home` `/timeline` `/ask-hengo/memories` 200.
- **Playwright e2e (local dev server, installed Chrome, no `HENGO_E2E_STORAGE_STATE`):** branch, all 15 specs: 63 passed, 21 failed, 91 skipped (mostly signed-in-only tests, incl. the Notes journey; the Notes sticky-bar test is skipped by design). **No new failures:** the same 8 spec files on `main` (`3dd2a57`) give 22 failed / 27 passed — all 21 branch failures, plus the Notes sticky-bar test. The pre-existing failures were a test-setup problem, not missing copy: with no Supabase URL in the environment the CSP blocked every data request before the specs' mocks saw it (18 of 21), plus three real spec drifts (single-page sign-up, an ambiguous "Today's practice" match, Chrome 157 reporting `overflow-x: clip`). Fixed in #125 (`fix/stale-e2e-specs`, merged into this branch): full suite 85 passed, 93 skipped, 0 failed. **Not done:** a signed-in visual check of the new mobile bar / Memory workspace.
- `apps/web/.env.example` was not updated (agent read denied) — add `NEXT_PUBLIC_FEATURE_NOTES=` there by hand if wanted.

## Current focus

1. **Notes retirement:** owner reviews and merges PR #124 (`feature/retire-notes`). Later cleanup (after a few weeks, separate decision): delete Notes code + flag, then — only with an explicit decision and backup — drop `kori_notes` / `kori_note_projects` (shared Orbit DB). List in `apps/web/docs/notes-projects.md`.
2. **Finance:** owner reviews and merges the D–F PR, then tries adding a transaction on a real iPhone (keyboard over the sheet, Safari toolbar, safe areas). Follow-ups in `finance-redesign.md` §7: `FinanceProgress` `div` inside row buttons, unused `hashSeriesColor`, no error on a failed budget removal, sheet-to-sheet focus return, and the `UI_SWEEP=1` route sweep.
3. **MCP live (from #111):** confirm whether the token hook is applied and the Vercel `MCP_*` env is set; then register ChatGPT as a second client. Note the project-knowledge tools are now off with Notes.
4. **Connected apps** (Settings → Security): list and revoke connector grants via Supabase `GET`/`DELETE /user/oauth/grants`.
5. **UI audit follow-ups (unchanged):** History "★" filters never match; `UnitEditor` `FieldLabel` is a `<p>`; sign-in tiles one colour per app; `public/app-process.png` artwork; Phase 6 sweep; remaining restyles (Chat leftovers, Interview, Roadmap, Recovery, vocab components).
6. **Carried over:** native-speaker pass on `lib/korean-phrasebook/work-seed.ts`; Planner slices 3–10; second-brain T2–T7; long-term MCP auth via h-space-api (#36); generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask`, `recovery-coach`; independent H-Vault security audit and restore drill.

## Notes for the next session

- **Playwright (fixed 2026-11-10, #125 `fix/stale-e2e-specs`, merged into this branch):** run `pnpm test:e2e` with `PLAYWRIGHT_EXECUTABLE_PATH` set to the installed Chrome (no Playwright browser is installed); the config now starts its own server (`pnpm exec next dev --port 3100`). That server always gets a synthetic `NEXT_PUBLIC_SUPABASE_URL` (`https://e2e-supabase.invalid`) + key unless real ones are exported: without a Supabase URL the CSP blocked every data request before the specs' `page.route` mocks saw it, which caused 18 of 21 "element not found" failures. It also means an e2e run can't reach the live, Orbit-shared database. Export real values only for the signed-in journey (`HENGO_E2E_STORAGE_STATE`); with `PLAYWRIGHT_BASE_URL`, start the server yourself with the same two variables. The other 3 were real spec drift (single-page sign-up since `60046fe`, an ambiguous "Today's practice" text match, Chrome 157 computing `overflow-x: clip` instead of `hidden`). Full suite: 85 passed, 93 skipped (signed-in or `UI_SWEEP=1`), 0 failed. To cover Notes, run `NEXT_PUBLIC_FEATURE_NOTES=true pnpm test:e2e` (the server the config starts inherits it).
- **GitHub Actions** was down for a billing lock as of 2026-11-09; not re-checked. Run lint/test/build locally before merging.

## 2026-11-10 - Finance redesign Phases D–F handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-10.
- **Checkout:** branch `feat/finance-redesign-de` from `main` at `271ac3a` (PR #122), worked in the worktree `../h-space-finance-de` so the owner's checkout (`feat/ask-hengo-entry`, untracked `.env.example`) stayed untouched. PR #111 (MCP consent) has since been merged by the owner; whether its token-hook migration was applied was not re-checked this session.
- **This session: Finance redesign Phases D, E and F** (UI only; record: `apps/web/docs/finance-redesign.md` §4 and §7).
  - **D — Transactions:** the floating + is the only Add; one search + "Filters"; flat day groups with sticky headings; two-line rows with details in the row menu; the sheet runs type → amount → currency → description → category → payment method → "More details".
  - **E — Budgets, Savings, Subscriptions** as one summary line + rows (Remove/Edit/Delete inside the sheets; merchant names behind a disclosure); **Review** as a narrative lede + flat lists; **Analytics** de-duplicated, keyboard/tap trend chart, ranked rows instead of donuts; **Settings** in three groups that save independently via the existing partial-update preferences endpoint.
  - **F — Validation:** `apps/web/tests/e2e/finance-screens.e2e.ts` (synthetic data) — overflow at 320–1440 light/dark on the seven routes, single Add, Filters by keyboard, chart by keyboard, and the add-transaction sheet at iPhone 15 Pro Max size (fit, 44px targets, ≥16px inputs, button contrast). Screenshot review fixed Analytics' ranked rows on phones and two small targets in the USD rate editor.
  - No API, type, query key, schema, validation, currency, calculation, auth or env change. Section ids that moved: `#analytics-comparison`, `#review-subscriptions`, `#settings-money-rule`, `#settings-email-reports`.
  - The three design skills the owner installed in `~/.claude/skills` (`frontend-design`, `ui-design-principles`, `ui-color-palettes`) were used as a checklist; the repo's visual system won where `frontend-design` pushed for a new look.
- **Verification (local, in the worktree):** `pnpm lint` 0 errors / 6 existing warnings; `pnpm test` 221 files, 2,404 tests passed (before the last two small fixes; their unit tests, tsc and eslint re-passed); `pnpm build:web` passed (needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); Playwright finance e2e 27/27 in local Chrome.
- **Playwright on this machine:** the config's `webServer` command (`pnpm dev -- --port 3100`) fails because pnpm passes the `--` to Next; start `pnpm exec next dev --port 3100` yourself and set `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3100`. No Playwright browser is installed; set `PLAYWRIGHT_EXECUTABLE_PATH` to the installed Chrome.
- **GitHub Actions** was down for a billing lock as of 2026-11-09; not re-checked. Run lint/test/build locally before merging.

## Current focus

1. **Finance:** owner reviews and merges the D–F PR, then tries adding a transaction on a real iPhone (keyboard over the sheet, Safari toolbar, safe areas — emulation can't check these). Follow-ups in `finance-redesign.md` §7: `FinanceProgress` `div` inside row buttons, unused `hashSeriesColor`, no error on a failed budget removal, sheet-to-sheet focus return, `UI_SWEEP=1` route sweep, and fix the Playwright `webServer` command.
2. **MCP live (from #111):** confirm whether the token hook is applied and the Vercel `MCP_*` env is set; then register ChatGPT as a second client.
3. **Connected apps** (Settings → Security): list and revoke connector grants via Supabase `GET`/`DELETE /user/oauth/grants`.
4. **UI audit follow-ups (unchanged):** History "★" filters never match; `UnitEditor` `FieldLabel` is a `<p>`; sign-in tiles one colour per app; `public/app-process.png` artwork; Phase 6 sweep; remaining restyles (Chat leftovers, Interview, Roadmap, Recovery, vocab components).
5. **Carried over:** native-speaker pass on `lib/korean-phrasebook/work-seed.ts`; Planner slices 3–10; second-brain T2–T7; long-term MCP auth via h-space-api (#36); generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask`, `recovery-coach`; independent H-Vault security audit and restore drill.

## 2026-11-09 - MCP sign-in live in production handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-09.
- **Checkout:** `main` at `882fa20` (PR #111 merged). The owner's main checkout has unrelated uncommitted work that isn't ours: a modified `apps/web/lib/api/finance-client.ts`, plus untracked `false`, `luyra-web/` and `v.title`. Leave them alone.
- **MCP sign-in is live in production (verified 2026-11-09 ~04:58 UTC).** Claude Code connects to `https://hengo.henheang.site/mcp` and the tools return the signed-in user's own data. Steps the owner took (times UTC):
  - Merged **#111** (consent page via Supabase OAuth REST + bridge token; return-after-sign-in). Deployed to production at 04:41.
  - Registered Claude Code as a public OAuth client: `client_id` `0d636b5e-03d0-4d6b-8e69-244f03cee0aa`, local callback port `8765` (user-level `hspace` entry in `~/.claude.json`).
  - Applied the access-token hook to the live Supabase project at 04:34 (`20261109043447 mcp_access_token_hook`; repo file `apps/web/supabase/migrations/20261109120000_mcp_access_token_hook.sql` still has the placeholders). The deployed `public.kori_mcp_access_token_hook` sets `aud = ["https://hengo.henheang.site/mcp", "authenticated"]` only for that `client_id`. `supabase_auth_admin` has execute on it. The owner enabled it as the Customize Access Token hook.
  - Set Vercel env at 04:38–04:41: `MCP_RESOURCE_URL`, `SUPABASE_OAUTH_ISSUER`, `MCP_ALLOWED_CLIENT_IDS` (production + preview), `MCP_WRITE_ENABLED` (production only).
- **The three open questions from #111 are settled:**
  - GoTrue accepts the bridge token on the consent endpoints.
  - The hook receives `client_id` for OAuth-server tokens.
  - The data API accepts the array `aud` (RLS-scoped reads work).
- **Why the first attempts failed.** At 04:22 production logged `[mcp] refusing request: MCP_ALLOWED_CLIENT_IDS is not set`. Then Claude Code reported "Got new credentials, but hspace rejected them on reconnect". That token was minted before the hook and env were all in place. A fresh `/mcp` → re-authenticate fixed it; no code change was needed. Note: `lib/mcp/auth.ts` deliberately doesn't log why a token was rejected. To diagnose, decode the token's `aud` / `client_id` / `iss` locally.
- **Smoke test (read-only):**
  - `get_hengo_server_info`: `hengo` v0.2.0, `ok`.
  - `get_today_overview`: 0 tasks today, 3 active goals.
  - `list_knowledge_projects`: `[]`.
  - No write tool was called.
- **Signing:** the Supabase JWKS has one ES256 key, which matches the pinned algorithms (`ES256`/`RS256`).
- **GitHub Actions is still down (account billing lock).** Unchanged from 2026-11-09 history entry: run `pnpm lint` / `pnpm test` / `pnpm build` locally before merging and treat red Web CI as "not run".
- **Worktrees:** `../h-space-mcp-consent-fix` (detached at `f8c3264`) wasn't created by the agent; ask before removing it. Empty leftover folders `../h-space-consent` and `../h-space-consent2` contain only `node_modules` links. Delete them in File Explorer, not with `rm -rf`.

## Current focus

1. **MCP follow-ups (owner decisions):**
   1. **Write tools are ON in production.** The server's instructions say "Write tools are on", so `MCP_WRITE_ENABLED=true`. The plan was to start it at `false`. Either keep it on, or set it to `false` and redeploy.
   2. **`MCP_KNOWLEDGE_PROJECT_IDS` is not set** on Vercel, so no Notes project is visible to the project-knowledge tools. Add the approved project ids, then redeploy.
   3. Sync the repo copy of the hook migration with what was applied (fill the placeholders, or note that the live version differs), so `supabase db diff` / a fresh environment doesn't diverge.
   4. Register ChatGPT as a second client. Its id must go in **both** the hook's `approved_clients` (a live SQL change; needs approval) and `MCP_ALLOWED_CLIENT_IDS`.
2. **Connected apps** (Settings → Security): list and revoke connector grants via Supabase `GET`/`DELETE /user/oauth/grants` (same REST-plus-bridge pattern). Makes the consent copy fully true and gives a kill switch.
3. **Owner:** follow up on the GitHub Support billing-lock ticket; re-run CI runs `42546995954` (#111), `42546156739` (#110) and `42546379616` (`main`) once it's lifted.
4. **UI audit follow-ups (unchanged):**
   - History "★" filters never match (`toCorrectionReview` doesn't map `rating`).
   - `UnitEditor` `FieldLabel` is a `<p>`.
   - Sign-in app tiles use one colour per app.
   - `public/app-process.png` needs new artwork.
   - Phase 6 sweep and keyboard pass.
   - Remaining restyles: Chat leftovers, Interview, Roadmap, Recovery; vocab `SentenceChallenge`/`VocabCard`/`VocabDeck`/`DeckBuilder`.
5. **Carried over:**
   - Native-speaker pass on `lib/korean-phrasebook/work-seed.ts`.
   - Planner slices 3–10; Finance redesign phases D–F; second-brain T2–T7.
   - Long-term MCP auth via h-space-api (#36) to replace the bridge-tied consent before the bridge is removed.
   - Generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask`, `recovery-coach`.
   - Independent H-Vault security audit and restore drill.

## 2026-11-09 - MCP consent spike (#111) and #106-#110 handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-09.
- **Checkout:** `main` at `651fc54` (PR #110 merged). Since the last snapshot the owner merged #106–#110. The owner's main checkout has unrelated uncommitted work that isn't ours: a modified `apps/web/lib/api/finance-client.ts`, plus untracked `false` and `luyra-web/`. Leave them alone.
- **Merged this session:**
  - **#106 (`fix/pr-validation`).** After merging `main` (conflicts were only in `HANDOFF*.md`; `main`'s version kept), it added only: History's empty-state "Open AI Coach" opens `/chat` instead of `?mode=corrections`, plus Prettier fixes in `docs/design-system.md` and `scripts/generate-app-icons.mjs`.
  - **#110 MCP project knowledge.** Three read tools (`list_knowledge_projects`, `list_project_notes`, `get_project_note`) and two write tools behind `MCP_WRITE_ENABLED` (`create_project_note`, `update_project_note`; no deletes, never moves a note between projects). Nothing is visible unless its project id is in `MCP_KNOWLEDGE_PROJECT_IDS`. Also fixed a regression: the "use them only when the user asks" write caveat had been pushed past the first 512 characters of the server instructions. Tests added for cross-user and non-allowlisted denials (identical denial text, so no existence oracle) and for updates scoped by `user_id` and `project_id`. Record: `docs/MCP_PROJECT_KNOWLEDGE.md`.
- **Open: draft PR #111 (`spike/mcp-consent-rest`). This is the MCP sign-in unblock, done web-only at the owner's request rather than via h-space-api#36.**
  - `/oauth/consent` called `supabase.auth.oauth.*`, which throws under the token bridge. New `lib/mcp-consent.ts` calls the same two Supabase Auth endpoints directly with the bridge token: `GET /auth/v1/oauth/authorizations/{id}` and `POST …/consent`. GoTrue source (`internal/api/oauthserver/authorize.go`) guards them with `requireAuthentication` plus a user lookup and no session check, the same as `/user`, which already accepts bridge tokens (`lib/server/ai.ts`). The bridge only _approves_; the MCP token is still minted by Supabase's OAuth server.
  - Return-after-sign-in: the `(main)` gate sends signed-out users to `/login?next=…`, and all three sign-in paths return there. `lib/safe-next-path.ts` accepts same-site paths only (no open redirect, no auth-page loop). Behaviour change: after a mid-visit sign-out, signing back in returns to that page instead of `/home`.
  - Consent copy no longer points at a "Supabase connected-apps settings" screen that users don't have.
  - **Migration, NOT applied:** `apps/web/supabase/migrations/20261109120000_mcp_access_token_hook.sql`. `public.kori_mcp_access_token_hook` sets `aud = [MCP_RESOURCE_URL, "authenticated"]` only for approved `client_id`s; every other token (H-Space and Orbit sign-ins) is unchanged. It has placeholders (`<your-domain>`, `<claude-code-client-id>`), and a guard aborts the migration until both are replaced.
  - **Unverified until the live test:** whether GoTrue accepts the bridge token on the consent endpoints; whether the hook's claims include `client_id` for OAuth tokens; whether the data API accepts an array `aud`.
- **Verification (local, at #111 `0010825`; the migration commit `23256c3` is SQL only):**
  - `pnpm lint`: 0 errors, 6 warnings (all already on `main`).
  - Prettier: passed.
  - `pnpm test`: 195 files, 2,115 tests passed.
  - `pnpm build:web`: passed. This machine needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`, or `next/font` can't fetch Google Fonts (TLS inspection).
- **GitHub Actions is down (account billing lock).** Every Web CI job fails in about 2s with 0 steps. The check-run annotation reads "account is locked due to a billing issue". The account (Hen-Heang, GitHub Free, $0 billable, no payment method) shows default $0 "Usage blocked" budgets, and editing them requires a payment method. The owner opened a GitHub Support billing-lock review. The owner chose to skip it for now: CI checks aren't required (no branch protection on `main`), and Vercel is unaffected. Until it's fixed, run `pnpm lint` / `pnpm test` / `pnpm build` locally before merging, and treat red Web CI as "not run".
- **Worktrees:** `../h-space-mcp-consent-fix` (detached at `f8c3264`) wasn't created by the agent; ask before removing it. Empty leftover folders `../h-space-consent` and `../h-space-consent2` contain only `node_modules` links. Delete them in File Explorer, not with `rm -rf`, which can follow the links into the pnpm store.

## Current focus

1. **MCP live (owner + agent), in order:**
   1. Owner checks the Supabase dashboard (look only): JWT keys (current ES256 or RS256; legacy HS256 still accepted, since the bridge needs it), Site URL and redirect URLs, OAuth server (enabled, path `/oauth/consent`, dynamic registration off), and whether a Customize Access Token hook already exists. If it does, merge into it; don't replace it, because Orbit shares the project.
   2. Owner registers Claude Code as a **public** OAuth client and adds `http://localhost:3000/**` to the redirects.
   3. Fill the hook placeholders. Applying it is a live SQL change and needs explicit owner approval; run its three test selects, then enable it.
   4. Run the local live test from the #111 PR body. Then the owner marks #111 ready and merges it, and sets Vercel `MCP_RESOURCE_URL`, `SUPABASE_OAUTH_ISSUER`, `MCP_ALLOWED_CLIENT_IDS`, `MCP_WRITE_ENABLED` (start `false`) and `MCP_KNOWLEDGE_PROJECT_IDS`. Deployment Protection must be off for production.
   5. Register ChatGPT as a second client afterwards.
2. **Connected apps** (Settings → Security): list and revoke connector grants via Supabase `GET`/`DELETE /user/oauth/grants` (same REST-plus-bridge pattern). Makes the consent copy fully true and gives a kill switch.
3. **Owner:** follow up on the GitHub Support billing-lock ticket; re-run the CI runs `42546995954` (#111), `42546156739` (#110) and `42546379616` (`main`) once it's lifted.
4. **UI audit follow-ups (unchanged):**
   - History "★" filters never match (`toCorrectionReview` doesn't map `rating`).
   - `UnitEditor` `FieldLabel` is a `<p>`.
   - Sign-in app tiles use one colour per app.
   - `public/app-process.png` needs new artwork.
   - Phase 6 sweep and keyboard pass.
   - Remaining restyles: Chat leftovers, Interview, Roadmap, Recovery; vocab `SentenceChallenge`/`VocabCard`/`VocabDeck`/`DeckBuilder`.
5. **Carried over:**
   - Native-speaker pass on `lib/korean-phrasebook/work-seed.ts`.
   - Planner slices 3–10; Finance redesign phases D–F; second-brain T2–T7.
   - Long-term MCP auth via h-space-api (#36) to replace the bridge-tied consent before the bridge is removed.
   - Generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask`, `recovery-coach`.
   - Independent H-Vault security audit and restore drill.

## 2026-11-08 - UI audit merges (#98-#105) handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-08.
- **Checkout:** `main` at `57e2d7d` (PR #105). PRs #98–#105 (the UI audit work below) were merged by the owner on 2026-11-08, 13:47–13:53 UTC, as merge commits; all branches are kept. Each merge started a Vercel production deploy; the last one was still deploying when this was written. No migration, API, auth, data or env change in any of them.
- **The UI audit (2026-11-08)** checked `apps/web` against `docs/design-system.md` and found the screens Phases 1–5b never reached, plus the app icon. Record: `apps/web/docs/ui-redesign-audit.md` (Phase 6 status, the vocab/History/Reading restyle sections) and `docs/design-system.md` §2 and §6.
- **Merged:**
  - **#98 App icon set.** `apps/web/scripts/generate-app-icons.mjs` draws the H-Space mark and renders `public/icons/*` + `public/favicon.ico`. Wired into layout metadata, the manifest (incl. maskable), `sw.js` (icon + mono badge) and the ten in-app logo spots. Re-run the script; don't edit its outputs.
  - **#99 Vocab review (Memory Lab).** `ReviewSession.tsx` on tokens. Quiz answers to 1–4 + Enter, with a guard so Enter on a focused button can't grade twice (tested). Fixes the results buttons collapsing on phones.
  - **#100 Icon pass.** 305 custom Lucide strokes removed (stroke 2). Exceptions: `Check` ticks at 3, the bottom nav's state stroke, `/finance`. Emoji UI icons → Lucide (`lib/chat-presets.ts` now carries `icon`). Five repeated nav icons made distinct. Quick Switcher icons neutral.
  - **#101 Phase 6a.** Eight dead components deleted. `/interview/script` versions use `Dialog`/`AlertDialog` — no `window.confirm`/`prompt`/`alert` left in `app/` or `components/`.
  - **#102 Phase 6b.** New `components/ui/reader-skeleton.tsx` for the Reading and Notes page loaders. Twelve hand-made empty blocks → `EmptyState`. Planner and Home already complied; the remaining spinners are in-button progress, which is correct.
  - **#103 Landing + brand.** `--brand-from/via/to` + `.text-brand-gradient`/`.bg-brand-gradient` from the icon — marketing surfaces only (design-system §2). Landing restyled. `opengraph-image.tsx` uses the real mark (Node runtime, generated at build).
  - **#104 History** and **#105 Reading** (unit reader + `UnitEditor`) restyled: flat surfaces, divided rows, `primary` accent, success/destructive only for state.
- **How it was merged:** `gh pr merge` is on the `.claude/settings.json` deny list, so the owner ran each merge. #101/#102 had their #100 overlap resolved on their branches first. #103 needed `main` merged in after #100 landed (GitHub flagged it although git merged it cleanly). All eight were rehearsed in order with `git merge-tree` before merging.
- **Verification (merged `main`, 2026-11-08):**
  - `pnpm lint` — 0 errors (5 pre-existing warnings).
  - `pnpm test` — 192 files, 2,075 tests passed.
  - `pnpm build` — passed.
  - GitHub Actions still can't run (billing lock: jobs fail with 0 steps). Vercel previews built every PR.
  - Each PR was checked rendered with Playwright at 390/1280, light and dark, synthetic data, all network mocked. Not done: a physical iPhone/Android install of the new icon, a real push showing the badge, real AI sentence results and audio in Memory Lab, a social-site preview of the share image.
- **PR #106 (`fix/pr-validation`)** began as a combined integration of #98–#104; since those merged individually, after merging `main` it only adds: History's empty-state "Open AI Coach" now opens `/chat` (not `?mode=corrections`, which opens an empty review that can't create a first correction), and Prettier fixes in `apps/web/docs/design-system.md` and `apps/web/scripts/generate-app-icons.mjs`.
- **Untracked, not ours:** `test-results/` at the repo root.

## Current focus

1. Owner: check the production site after the deploys; re-add H-Space to the iPhone home screen for the new icon. Fix the GitHub billing lock so Actions CI runs again.
2. UI audit item 4, remaining screens: Chat leftovers (`ChatWindow`, `RealtimeVoicePanel`, `CorrectionsReview`), Interview (`components/interview/*`), Roadmap, Recovery visuals. The rest of vocab: `SentenceChallenge`, `VocabCard`, `VocabDeck`, `DeckBuilder`.
3. Follow-ups found during the audit:
   - History's "★ 4–5 / ★ 1–3" filters can never match — `toCorrectionReview` (`lib/api/learning.ts`) doesn't map `rating` (or `englishTranslation`). Hide the filters or map the data.
   - `UnitEditor`'s `FieldLabel` is a `<p>`, not a `<label>` — fields are announced by placeholder only.
   - Sign-in app tiles (`components/auth/auth-shell.tsx`) still use one colour per app.
   - The landing's "How it works" image (`public/app-process.png`) needs new artwork (old "H" logo).
   - Phase 6 still open: sweep at all widths in both themes, keyboard pass through dialogs/sheets, `@axe-core/playwright` (owner's OK needed).
4. Carried over: native-speaker pass on `lib/korean-phrasebook/work-seed.ts`; Planner slices 3–10; Finance redesign phases D–F; second-brain T2–T7; MCP auth decision; generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask`, `recovery-coach`.

## 2026-11-08 - App icon set (PR #98) handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-08.
- **Checkout:** `ui/app-icon-set`, branched from `main` at `11a66f8` (PR #97, the reminder handoff fix). Committed and opened as a PR at the owner's request. No migration, API, auth or data change.
- **App icon set** (record: the "app icon set" status under Phase 6 in `apps/web/docs/ui-redesign-audit.md`):
  - **Before:** every icon slot (favicon, Apple touch icon, all manifest entries, push icon and badge) loaded `H Space Icon.png` (1254px, 1.6 MB, artwork inside a black margin). The sized `public/icon-192/512`, `apple-icon` and `favicon-32` PNGs were the old Hengo mark and unreferenced; they're deleted.
  - **Now:** `apps/web/scripts/generate-app-icons.mjs` draws the mark once as SVG and renders every size with Playwright's Chromium into `public/icons/` plus `public/favicon.ico`. Re-run it (`node scripts/generate-app-icons.mjs` from `apps/web`) rather than editing outputs.
  - The crossbar is a shallow wave on purpose: a steep diagonal read as "N" at 16–32px.
  - **Wired in:** `app/layout.tsx` icons, `site.webmanifest` (real sizes + maskable), `sw.js` (192px icon, white mono badge), and the ten in-app logo spots, which now use `icons/h-space-mark.svg` with the wrapper radius matching the mark's 22.5% corner.
  - `H Space Icon.png` stays as source artwork (no longer served); `hengo-icon.png` stays the AI Coach avatar.
- **Verification (2026-11-08):**
  - `pnpm lint`: 0 errors (5 pre-existing warnings).
  - `pnpm test`: 192 files, 2,071 tests passed.
  - `pnpm build`: passed.
  - On `pnpm start`: every icon URL returns 200 with the right content type; head links emitted. Screenshots of the shell sidebar (light/dark), tablet rail, login, 404 and landing show the mark with no CSP errors.
  - Not done: a physical iPhone/Android install, and a real push to see the badge. Existing home-screen installs keep the old icon until re-added.
- **Untracked, not ours:** `test-results/` at the repo root.

## Current focus

1. Owner: review the redrawn mark (`apps/web/public/icons/icon-512.png` and `favicon-32.png` on the branch) and merge the icon PR; then re-add H-Space to the iPhone home screen to pick up the new icon.
2. UI audit follow-ups, in order (from the 2026-11-08 audit):
   - **Vocab review flow:** `components/vocab/ReviewSession.tsx` and related files hold the most off-system styling.
   - **Icon pass:** Lucide stroke 2 (171 icons at 2.5, 71 at 3), Lucide instead of emoji as UI icons (`ReviewSession`, `DeckBuilder`, `ChatWindow`), one colour per meaning.
   - **Screen-by-screen restyle:** History, Reading, Chat leftovers, Interview, Roadmap, Recovery visuals.
   - **Phase 6 consistency pass:** skeletons over the ~98 ad-hoc spinners, `EmptyState` (4 users), `AlertDialog` for the three `window.confirm` calls in `interview/script`, and deleting the 8 dead components.
   - **Landing/brand pass:** the OG image logo and the landing's blue gradients.
3. Carried over: native-speaker pass on `lib/korean-phrasebook/work-seed.ts`; fix the GitHub billing lock so Actions CI runs; Planner slices 3–10; Finance redesign phases D–F; second-brain T2–T7; MCP auth decision; generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask`, `recovery-coach`.

## 2026-11-06 - Korean for my work + reminder reconcile fix handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-06.
- **Checkout:** `main` at `d497eaa`. PR #96 (`feat/work-korean-focus`) was merged by the owner on 2026-11-06 and Vercel's production deploy completed. The branch is kept.
- **Feature: "Korean for my work"** (record: `apps/web/docs/korean-for-work.md`). A focus inside Learning, not a new nav item:
  - **Analyzer** (`/chat?mode=analyze`):
    - Results come main-point first (what it means → what to do → My reply → useful language → practice → collapsed details).
    - The editable box is the payload; a sensitive-text warning offers to replace fragments with placeholders.
    - Analyzer history is now **opt-in**.
    - Save to Phrasebook goes through an editable, idempotent draft.
  - **Phrasebook:**
    - Readable situation labels.
    - Compact Filters popover/sheet with active count, removable chips and Clear all.
    - New 25-card starter pack `work-communication`, with 6 comprehension cards.
    - Saved messages go to a private "My work messages" collection.
  - **Work practice** — new `/phrasebook/practice?mode=work` mode. Reply typed or spoken-then-corrected; meaning-first feedback; never a pronunciation score.
  - **Mission engine** — with the goal set to Workplace Korean, one `work_message` step; due reviews are trimmed to fit the time budget, and the backlog is kept and shown as secondary text.
  - **Learning Hub** — compact "Korean for my work" card.
- **Data:** stays in Supabase/RLS. No h-space-api change, since Learning migration is phase 4 and hasn't started.
- **Migration applied 2026-11-06 at the owner's request:** `apps/web/supabase/migrations/20261106120000_work_korean_focus.sql`, recorded live as `20261106145253 work_korean_focus`. Verified: three nullable columns on `kori_phrase_cards`, `work_message` in the mission item check, RLS still on, row counts unchanged (132 cards, 84 items).
  - Adds three nullable `kori_phrase_cards` columns and a `work_message` mission item type.
  - The app degrades without it: card inserts retry without the columns; the mission plan is rebuilt without the work step on `23514`.
  - The rollback block is at the end of the file.
- **Also changed:**
  - `jsonAiRoute` and the analyzer stream no longer return provider error text.
  - New shared `userDataBlock()` in `lib/server/ai.ts`.
  - `ChipSelect` takes an optional `getLabel`.
- **Verification (2026-11-06):**
  - `pnpm lint` — 0 errors (5 warnings, all pre-existing).
  - `pnpm test` — 192 files, 2,070 tests passed.
  - `pnpm build` — passed.
  - `tests/e2e/work-korean.e2e.ts` — 10/10 against a dev server with synthetic Supabase env, all network mocked; screenshots in `apps/web/test-results/work-korean/` (git-ignored).
  - Not done: a real-account run (it would seed the pack into live data), a physical device / WebKit run, and a human review of real model outputs and the pack's romanization.
- **Untracked, not ours:** `test-results/` at the repo root.
- **Reminder reconcile fix applied 2026-11-06 at the owner's request:** `20261105121000_fix_reminder_reconcile_alias.sql`, recorded live as `fix_reminder_reconcile_alias`. Verified: one function overload, alias clash gone, execute still revoked from `anon`/`authenticated`; `kori-reminder-delivery-check` failed every minute through 15:05 UTC and **succeeded from 15:06 UTC**. `kori_reminder_deliveries` was empty, so nothing was stuck — the next reminder that fires is the first end-to-end delivery check.

## Current focus

1. Owner: open the Phrasebook once signed in (adds the new starter pack); from the next day's plan, check the work-message step. Fix the GitHub billing lock so Actions CI runs again.
2. Native-speaker pass on `lib/korean-phrasebook/work-seed.ts` (Korean + romanization).
3. Carried over: review the Home redesign PR; Planner slices 3–10; Finance redesign phases D–F; second-brain T2–T7; MCP auth decision.
4. Follow-up candidates: the same generic-error treatment for `chat/stream`, `goals/coach`, `memory/ask` and `recovery-coach` (they still echo `err.message`).

## 2026-11-05 - Home focused redesign handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-05.
- **Checkout:** `feat/home-focused-redesign` in the worktree `E:\Fullstack\h-space-home-redesign`. The Home work was committed at the owner's request, merged with `origin/main` (Luyra-link PR #92 and earlier), and pushed for a PR. No migration, API, auth or data change.
- **Home redesign:** `/home` now leads with the greeting, the date and Quick Capture. Below that come full-width Today tasks, a compact Progress row (goals, habits, learning), Continue (recent destinations), and up to four app shortcuts. The signed-in promo banner (`HomeHero`) and the duplicate `SnapshotMetrics` row were removed. Existing query caches, routes, task completion, habit, favourite, capture and AI interactions are kept.
- **Components:** shared `CompactSummary` and `AppShortcut` are in `components/home/home-primitives.tsx`. A new `QuickAccess.test.tsx` was added. `apps/web/AGENTS.md`'s Overview description and `docs/design-system.md` are updated.
- **Verification after merging main:**
  - `vitest run` passed (182 files, 1,976 tests).
  - `tsc --noEmit`, ESLint and Prettier are clean on the Home files.
  - Earlier on this branch, before the merge: a production build passed, and light and dark Chrome route sweeps passed at 320–1440px.
  - Still open: populated-widget states were not seen with fixtures, because some widgets stayed in skeleton or error states. There was no physical device or WebKit run.
- **Branch clean-up (2026-11-05):**
  - All open PRs are merged.
  - Merged local branches and worktrees were removed: `h-space-pr72`, `-migration`, `-finance-redesign`, `-phase5`, `-learning`.
  - Kept at the owner's request: `chore/claude-ship-skill-lint-hook`.
  - Still to do by the owner: delete the merged remote branches (the guard hook blocks pushes from `main`), `git branch -D feat/spring-migration-inbox` (its patch is in main), and `git branch -D integrate/luyra-finance` (owner chose to drop it).
- **Untracked, not ours (main checkout):** `false`, `luyra-web/`, the owner's change in `apps/web/lib/api/finance-client.ts`, and `test-results/playwright/.last-run.json`.
- **Still open from the reminder work:** `20261105121000_fix_reminder_reconcile_alias.sql` is not applied yet.

## Current focus

1. Owner: review the Home redesign PR (ideally signed in with real data, to see the populated widgets).
2. Docs/structure clean-up: being redone on fresh `main` (from the old `chore/repo-structure-cleanup` worktree).
3. Planner slices 3–10 and the Tasks-as-default decision; Finance redesign phases D–F (see `HANDOFF_HISTORY.md`).
4. Carried over: apply the reminder migration; second-brain T2–T7; MCP auth decision.

## 2026-11-05 - Remove Luyra app link handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-05.
- **Checkout:** `chore/remove-luyra-app-link`, cut from `origin/main` at `6f7dd44` (Planner UX PR #90 merged). Committed and pushed for a PR at the owner's request. No migration, API or data change.
- **Luyra app link removed:** done at the owner's request, since Finance now lives in H-Space at `/finance`. `lib/projects.ts` no longer has the Luyra card or `LUYRA_FINANCE_URL`. The card is gone from `/apps`, the public landing page's My Apps section, Overview's My Apps grid and the app count. The Finance nav item (`apps-luyra` → `/finance`) is unchanged: sidebar, My Apps tab, phone tab, and Quick Switcher, where "luyra" is still a keyword. A stale `luyra` favourite in localStorage is harmless, because favourites only match existing projects.
- **Docs:** `apps/web/AGENTS.md`, the `lib/navigation.ts` comment and `docs/LUYRA_MIGRATION.md` (the step 2 note and step 6, Cutover) now say the card was removed.
- **Tests:** the "My Apps card links to Luyra" case in `components/vault/vault-dashboard.test.tsx` now asserts there is no Luyra card or external Luyra link.
- **Verification:** `pnpm test:web` passed (178 files, 1,958 tests); `tsc --noEmit` clean; ESLint and Prettier clean on the changed files. Not run: `pnpm build`, a browser check.
- **Not changed:**
  - The sign-in page tile "Luyra · Personal finance" in `components/auth/auth-shell.tsx`. It's decorative, not a link.
  - `apps/luyra` and `luyra.henheang.site`. Those belong to the cutover step.
- **Untracked, not ours:** `false` at the repo root, `luyra-web/`, the owner's change in `apps/web/lib/api/finance-client.ts`, and `test-results/playwright/.last-run.json`. Left unstaged.
- **Still open from the reminder work:** `20261105121000_fix_reminder_reconcile_alias.sql` is not applied yet.

## Current focus

1. Owner: merge the Luyra-link PR, and decide whether the sign-in tile should say "Finance".
2. Planner: owner decision on Tasks-as-default, then slices 3–10. See the top `HANDOFF_HISTORY.md` entry and `apps/web/docs/planner-ux-audit.md`.
3. Finance redesign phases D–F and the "Keep Luyra's look" wording. See the second `HANDOFF_HISTORY.md` entry.
4. Carried over: apply the reminder migration; second-brain T2–T7; MCP auth decision.

## 2026-11-05 - Planner UX slices 1–2 handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-05.
- **Checkout:** `feat/planner-ux`, open as PR #90. Cut from `fix/recovery-loading-skeletons` at `49d7c53`; `origin/main` (finance redesign PR #89, skeletons PR #88) merged in on 2026-11-05 to clear a `HANDOFF.md` conflict. The previous Finance snapshot is now the top entry in `HANDOFF_HISTORY.md`. No migration, API or data change.
- **Planner UX audit:** `apps/web/docs/planner-ux-audit.md` covers every Planner route, dialog and sheet. It has prioritised findings with file:line references, 7 real bugs (B1–B7), a nav proposal, shared-component recommendations and a 10-slice plan.
- **Nav recommendation:** keep all five Planner tabs visible. They fit on one line from 375px, and only 320px wraps. Don't add a "More" overflow. The default landing route stays `/goals`. Making Tasks the default needs an owner decision.
- **Slice 1 (done, committed):**
  - `TodaysTasks.tsx`: rows no longer repeat "Anytime" / "Overdue" under the matching group header. The word stays as sr-only text because the headers are `aria-hidden`. Scheduled-but-late tasks still show the red "Overdue · HH:MM".
  - `GoalsHubHeader.tsx` has a new `newGoalEmphasis` prop. On Tasks, New goal is an outline button, so the composer is the one primary action.
  - New test: `TodaysTasks.test.tsx` (4 cases).
- **Slice 2 (done, committed):** behaviour bug fixes B1, B2, B4, B5 and B7, each with a test. Details are in audit §7.
  - B1: travel goals can now be submitted.
  - B2: the Inbox Tag filter now works.
  - B4: the calendar task sheet has one close button instead of two.
  - B5: deleting from the Edit sheet asks for confirmation once.
  - B7: calendar task titles are no longer cut to 23 characters.
- **Slice 2 verification:**
  - `pnpm test:web` passed: 175 files, 1,929 tests.
  - `pnpm lint`: 0 errors. `tsc` is clean.
  - Overflow sweep of `inbox`, `goals/calendar` and `goals/create/custom` at 375/1440 passed.
  - The calendar body was still compiling in the screenshot, so the new two-line rows weren't seen in a browser.
- **Slice 1 verification:**
  - `pnpm test:web` passed: 171 files, 1,919 tests.
  - `pnpm lint`: 0 errors, 5 warnings, none from these files. `tsc --noEmit` is clean.
  - Narrowed UI sweep at 320/375/1440 for `goals`, `goals/tasks`: no overflow. Before/after screenshots are in `apps/web/test-results/ui-sweep/planner-{before,after}/` (gitignored).
  - `/goals/[id]` failed to render in both sweeps because the local `next dev` crashed ("Jest worker … child process exceptions") under low memory.
  - Not run: `pnpm build` (machine low on memory), dark mode, and 390/430/768/1024 widths.
- **Playwright on this machine now:** `chromium-1208` is a partial install, a single DLL plus a leftover `__dirlock`, and the headless shell is missing. Use `PLAYWRIGHT_EXECUTABLE_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"`.
- **Untracked, not ours:** `false` at the repo root, `luyra-web/`, the owner's change in `apps/web/lib/api/finance-client.ts`, and `test-results/playwright/.last-run.json`. Left unstaged.
- **Still open from the reminder work:** `20261105121000_fix_reminder_reconcile_alias.sql` is not applied yet.

## Current focus

1. Owner: review slice 1 and the audit, then decide on the Tasks-as-default landing question.
2. Next: slice 3 (one primary action per Planner tab, drop the "View all" links that duplicate tabs, remove the create page's `PageHero` and extra `h1`s).
3. Then slices 4–10 in order: primary action per tab, task composer, goals list, goal detail header/body, create flow, calendar/inbox, dialog width + full responsive sweep.
4. Finance redesign follow-ups (phases D–F and the "Keep Luyra's look" wording): see the top `HANDOFF_HISTORY.md` entry.
5. Carried over: apply the reminder migration; second-brain T2–T7; MCP auth decision.

## 2026-11-05 - Finance redesign (phases A–C) handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-05.
- **Checkout:** worktree `E:\Fullstack\h-space-finance-redesign`, branch `feat/finance-redesign`, cut from `origin/main` at `cd6fd41` (PR #88 merged). **Uncommitted; nothing pushed.** UI only: no migration, API, type, validation, calculation, auth or deployment change. The main checkout (`fix/iphone-responsive-pass`, with the owner's uncommitted iPhone work) was not touched.
- **Finance redesign, phases A–C** (full write-up: `apps/web/docs/finance-redesign.md`).
  - **Audit** of all eight Finance screens with file:line references, and a plan for phases D–F.
  - **Foundation:**
    - `app/(main)/finance/luyra-theme.css` keeps only Finance's money colours (income green, watch amber, chart palette). Finance now inherits H-Space's surfaces, violet accent, radius and 16px body; before, it overrode them with Luyra's zinc palette and a 14px base.
    - Finance primitives: 18/14px section type, neutral metric tiles (no tinted chips or coloured borders), sans tabular amounts, and `AmountText` wraps huge amounts between digit groups.
    - The base `Button` is 44px on touch at any width.
    - `FinanceNav` is now underline tabs: Overview · Transactions · Budgets · More below 1280px, all eight from 1280px. More takes the open page's name.
    - The floating Add is a round + above the AI launcher on phones, and a labelled "Add transaction" pill from 768px.
  - **Overview:** `finance-overview.tsx` went from 1,047 lines to an orchestrator over `components/finance/overview/*`: cash-flow summary, budget and spending, recent activity, needs attention, insights. Display helpers are in `lib/finance/overview-display.ts`. Every metric stays. Five KPI tiles plus about eight more cards became one summary and a few grouped surfaces. At 375px the page went from 4,871px to about 3,450px tall.
- **Tests:** new `lib/finance/overview-display.test.ts`, `components/finance/finance-nav.test.tsx`, and `tests/e2e/finance-overview.e2e.ts`. The e2e uses synthetic data only. It covers overflow at 7 widths with typical and extreme data, dark mode, nav keyboard behaviour, long More labels, and the Add button against the AI launcher.
- **Verification (in the worktree):**
  - `pnpm lint`: 0 errors; the 5 warnings are pre-existing and not in Finance.
  - `pnpm test:web`: 173 files, 1,944 tests passed.
  - `pnpm build:web`: passed (synthetic `NEXT_PUBLIC_SUPABASE_*` values plus `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`).
  - `finance-overview.e2e.ts`: 9/9 passed.
  - `UI_SWEEP` over all 8 Finance routes at 320/375/768/1024/1440: no overflow.
  - Screenshots are in `apps/web/test-results/ui-sweep/finance-before|finance-after/` and `apps/web/test-results/finance-redesign/` (gitignored).
- **Local run notes:** the Playwright Chromium folder (`ms-playwright/chromium-1208`) was half-installed with a lock held, so e2e ran on system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"`). The worktree dev server ran on :3217 with synthetic Supabase env values; port 3200 was taken.
- **Doc conflict to resolve:** root `AGENTS.md` §Product domains 4 says "Keep Luyra's look", and `docs/LUYRA_MIGRATION.md:4` says "keeping Luyra's look". This redesign deliberately moves Finance onto H-Space's design system, at the owner's request. Left unedited for the owner to reword.
- **Still open from earlier:** `20261105121000_fix_reminder_reconcile_alias.sql` is not applied yet (see history).

## Current focus

0. Owner: review `feat/finance-redesign` (screenshots above, or run it). Then decide whether to commit and open a PR, and update the "Keep Luyra's look" wording.
1. Phase D: Transactions. Start with the duplicate Add on phones (toolbar + floating + next to the AI launcher), then flat day groups, two-line rows, one search/filter control, and progressive disclosure in the sheet.
2. Phase E: Budgets, Savings, Subscriptions as rows; Review as a narrative; Analytics de-duplicated; Settings grouped (plan in `apps/web/docs/finance-redesign.md`).
3. Carried over: apply the reminder reconcile fix and confirm `kori-reminder-delivery-check`; reminder follow-ups; second-brain T2–T7; the MCP auth decision.

## 2026-11-05 - Loading skeletons and tab-row wrapping handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-05.
- **Checkout:** `fix/recovery-loading-skeletons`, cut from `origin/main` at `4692635` (Finance quick-add PR #86 merged). Uncommitted; nothing pushed. No migration, API or data change.
- **Loading-state audit:** every page under `app/(main)` was checked for what it shows while fetching. Most already render `components/ui/skeleton.tsx` (shimmer) or, in Finance, Luyra's own `bg-secondary animate-pulse` blocks (kept on purpose to preserve Luyra's look). Route-level `loading.tsx` files are deliberately not being added: nearly every page is a client component that fetches on mount, so `loading.tsx` wouldn't cover that wait.
- **Fixed:** six recovery pages (`growth/recovery/{insights,review,plan,check-in,debrief,settings}`) returned `null` while loading, showing a blank screen. They now render the new `components/recovery/RecoveryPageSkeleton.tsx` (`role="status"`, `aria-busy`, width matches each page, optional header block). `components/reminders/ReminderButton.tsx` now holds its icon-button footprint while loading (only when `allowCreate`, since otherwise it usually stays hidden) so neighbouring actions don't shift.
- **Finance tab bar:** `components/finance/finance-nav.tsx` no longer scrolls sideways (it used `overflow-x-auto` + `min-w-max` from `sm` up, which scrolled wherever the content was under ~750px). It's now a container-query layout in the same position: 2 → 3 → 4 columns (two even rows) and a single row once the bar is ≥ 50rem. Checked in Chrome by narrowing the Finance column from 320px to 952px: no overflow and no clipped labels at any width.
- **Workspace tab rows:** `WorkspaceTabs`, `GoalDetailNav` and `ReviewTabs` also stopped scrolling sideways. They now `flex-wrap`, with `px-2` on phones (`sm:px-3` up), in the same position and style. Measured in Chrome (phone simulated at 16px root, 343/398px): Planner fits one row even at 375px (it used to scroll); Learning wraps 3+3 at 375px and 4+2 at 430px (it scrolled on every phone); Growth, Notes and My Apps stay one row. At ~650px tablet width Learning's last tab ("Listening") wraps alone. `docs/design-system.md` now says nav tab rows wrap and never scroll.
- **Tests:** new `RecoveryPageSkeleton.test.tsx`; two loading-state cases added to `ReminderButton.test.tsx`.
- **Verification:** `pnpm test:web` passed (170 files, 1,915 tests); `pnpm build:web` passed (with `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); `tsc --noEmit` clean; ESLint and Prettier clean on the changed files. Not run: a browser check at 375/768/1024/1440px (the loading state needs a signed-in session plus a throttled network to see).
- **Untracked, not ours:** an empty file named `false` at the repo root and `luyra-web/`; an owner's one-line change in `apps/web/lib/api/finance-client.ts` carried over from the previous checkout. Left untouched and unstaged.
- **Still open from the reminder work (see history):** `20261105121000_fix_reminder_reconcile_alias.sql` is **not applied yet**. Until it is, reminders send but their delivery rows stay `pending`.

## Current focus

0. Owner: review the skeleton change (throttle the network in DevTools and open `/growth/recovery/review`), then commit on this branch and open a PR.
1. Apply `20261105121000_fix_reminder_reconcile_alias.sql`, then confirm `kori-reminder-delivery-check` succeeds in `cron.job_run_details`.
2. Owner: create a reminder a few minutes ahead and check `kori_reminder_deliveries` and the Reminders page.
3. Carried over: reminder follow-ups (no retry, "Open KoriAI" Telegram label, Edge Function source not in the repo), second-brain slices T2–T7, and the MCP auth decision before T10–T13.

## 2026-11-05 - Reminder delivery tracking handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-05.
- **Checkout:** `fix/reminder-delivery-tracking`, cut from `origin/main` at `2c6c37a` (PR #84 merged). Committed and pushed for a PR at the owner's request.
- **Notification audit:** three separate systems, none connected. (1) The header bell only shows shared-goal events from Orbit's `notifications` table (polled every 60s). (2) Universal reminders: `kori_reminders` → `pg_cron` `kori_dispatch_reminders` → Telegram + Web Push (`kori-send-push` Edge Function). (3) Finance alerts: Vercel crons in `app/api/finance/cron/*` → Telegram (+ push only from Neon subscriptions, which only Luyra can create).
- **Reminder delivery tracking — applied to the live Supabase database 2026-11-05 with owner approval** (`apps/web/supabase/migrations/20261105120000_reminder_delivery_tracking.sql`). Before applying, the live `kori_dispatch_reminders` / `kori_dispatch_push` were compared with the repo and matched. New `kori_reminder_deliveries` table (owner-readable under RLS), `kori_send_reminder` (the reminder loop's new sender) and `kori_reconcile_reminder_deliveries` (new per-minute job `kori-reminder-delivery-check`, reads `net._http_response`). The outcome goes into `kori_reminders.last_error`, which the Reminders page already shows. `kori_dispatch_push` is unchanged for the holiday, weather and streak alerts. Execute is revoked from `anon`/`authenticated` on all three functions (verified).
- **iPhone push:** none of the 2 live push subscriptions is from an iPhone (both `fcm.googleapis.com`, from July). iOS only exposes Web Push to a Home Screen web app, and Settings used to just say "Not supported in this browser". It now detects an iPhone/iPad Safari tab (`lib/push-environment.ts`, tested) and tells the owner to Add to Home Screen first.
- **Code:** the reminder dialog uses the device timezone (`getDeviceTimeZone` in `lib/reminders.ts`, falling back to Seoul) instead of always Seoul. The service worker and the test push/Telegram titles say "H-Space" instead of "KoriAI".
- **Verification:** `vitest run` passed (168 files, 1,904 tests); `tsc --noEmit` clean; ESLint and Prettier clean on the changed files. Not run: `pnpm build:web`, a browser check. **No end-to-end delivery observed yet**: there were 0 active reminders when the migration went in, so the new path hasn't handled a real send.
- **Untracked, not ours:** an empty file named `false` at the repo root and `luyra-web/`. Left untouched.

- **⚠ Follow-up fix NOT applied yet:** the first apply left `kori_reconcile_reminder_deliveries` failing every minute (`column reference "d.reminder_id" is ambiguous`: a SQL alias clashed with the loop variable `d`). The corrected function is in `apps/web/supabase/migrations/20261105121000_fix_reminder_reconcile_alias.sql`; applying it was blocked by the agent permission check and needs the owner. Until it's applied, reminders still **send** normally, but their delivery rows stay `pending` and no outcome reaches the Reminders page.

## Current focus

0. Apply `20261105121000_fix_reminder_reconcile_alias.sql`, then confirm `kori-reminder-delivery-check` succeeds in `cron.job_run_details`.
1. Owner: create a reminder a few minutes ahead (Settings → Reminders), then check `kori_reminder_deliveries` for its rows and the Reminders page for any "Not delivered — …" message.
2. Open follow-ups: no retry for failed deliveries; the Telegram button on holiday/weather/streak alerts still says "Open KoriAI" (in `kori_dispatch_push`); `kori-send-push` / `kori-send-telegram` source isn't in this repo; the unused finance browser-push path can go once Luyra is retired; reminders aren't shown in the bell.
3. Carried over: second-brain slices T2–T7 (`docs/SECOND_BRAIN_ARCHITECTURE.md`), and the MCP auth decision before T10–T13.

## 2026-11-04 - Second-brain foundations handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04.
- **Checkout:** `feat/second-brain-foundations`, cut from `origin/main` at `764d29f` (typography PR #82 and the Finance PRs #77–#81 already merged). It holds slices T1 and T6 plus the audit doc, committed and pushed for a PR at the owner's request. No migration or h-space-api change was made.
- **Second-brain audit + plan:** `docs/SECOND_BRAIN_ARCHITECTURE.md` covers both repos: as-is inventory, target architecture (one owner per domain, shared context providers, propose → approve → execute), roadmap, gap analysis, Smart Capture / Daily Focus / Weekly Review designs, security design, and tasks T1–T13.
- **Slice T1 shipped (uncommitted):** Morning Brief and Weekly Review now flag goals by **live** health (`computeListGoalHealth`, most severe first) instead of the never-written `goals.health_status` column, which made both reviews always report that no goal needed attention. The review AI route now sends its context inside a neutralised `<user_data>` block (new `apps/web/lib/server/user-data.ts`). Files: `apps/web/lib/review.ts`, `lib/review.test.ts`, `lib/server/user-data.ts` (+ test), `app/api/ai/review/summarize/route.ts` (+ first AI-route test), `apps/web/docs/second-brain-implementation.md`, `docs/SECOND_BRAIN_ARCHITECTURE.md`.
- **Slice T6 shipped (uncommitted):** the MCP server's `initialize` instructions are now built per connection (`buildServerInstructions(surfaceFor(ctx))` in `apps/web/lib/mcp/server.ts`) from `READ_TOOL_NAMES`/`WRITE_TOOL_NAMES` (`lib/mcp/tools/index.ts`). They used to say only `get_hengo_server_info` existed. `lib/mcp/server.test.ts` fails if the instructions and `tools/list` ever disagree. Stale comments fixed in `app/mcp/route.ts` and the consent page; `apps/web/docs/chatgpt-mcp-integration.md` now flags that MCP is unreachable since sign-in moved to h-space-api.
- **Verification (T1):** `pnpm test:web` passed (166 files, 1,880 tests); `pnpm build:web` passed (with `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); `pnpm lint:web` showed 0 errors and 5 pre-existing warnings; `tsc --noEmit` was clean. No browser check of `/review/*` was run.
- **Untracked, not ours:** an empty file named `false` at the repo root (created 17:48) and `luyra-web/`. Left untouched.

## Current focus

1. Owner review of `docs/SECOND_BRAIN_ARCHITECTURE.md`, then commit T1 on a feature branch.
2. Next small slices, no migrations needed: T2 (Daily Focus), T3 (inbox conversion hardening), T4/T5 (Smart Capture), T7 (Ask Hengo `userDataBlock` + retrieval tests).
3. Owner decision needed before T10–T13: how MCP authenticates now that sign-in is h-space-api (`/mcp` is unreachable end to end — §4.1 of the doc), and the inbox cutover.

## 2026-11-04 - Typography handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04.
- **Checkout:** `feat/finance-telegram-push` at `b97e468` (same HEAD as `origin/feat/finance-alert-jobs`; this local branch has no upstream configured). Typography work is uncommitted; no commit, push, or deploy was made.
- **Typography:** Added the global Inter / Pretendard Variable / Noto Sans Khmer font stack; licensed Pretendard variable Unicode subsets are served locally. Added shared size, weight, and line-height tokens and replaced undersized readable text across app routes and components.
- **Responsive review:** Synthetic UI sweep passed 13 representative routes in light mode and 7 routes in dark mode at 320, 375, 390, 430, 768, 1024, and 1440 px, with no horizontal overflow or readable text below 13px. Production screenshots: `apps/web/test-results/ui-sweep/typography-production-2026-11-04/` and `apps/web/test-results/ui-sweep/typography-dark-2026-11-04-dark/` (ignored).
- **Verification:** `pnpm test:web` passed (1,860 tests); `pnpm build:web` passed with `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` (163 static pages generated). `pnpm lint:web` remains blocked by two hook-rule errors in the pre-existing untracked Finance Telegram route; five existing warnings also remain.
- **Uncommitted work preserved:** Existing Finance settings, report/export/email/Telegram and navigation changes plus untracked `luyra-web/`. Do not stage or discard unrelated work.

## Current focus

1. Review the Finance work on the current branch and preserve all concurrent edits.
2. Keep Finance data in Neon and the independently deployable Luyra configuration unchanged.
3. No live data, deployment configuration, or Git remote was changed during this typography task.


## 2026-11-04 - Pre-typography handoff snapshot

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04.
- **Checkout:** feat/finance-settings at a820e7b, tracking origin/feat/finance-review. No commit or push was made during this navigation update.
- **Navigation:** Finance is a global sidebar destination and remains the fourth mobile bottom-bar tab. My Apps was removed from the global workspace sidebar and added as a Settings destination. Finance's seven local page tabs remain intact.
- **Verification:** 116 navigation tests passed; pnpm build passed; Prettier passed for changed navigation files. Settings and Finance passed the synthetic UI route sweep at 430, 1024, and 1440 px with no horizontal overflow. Screenshots: apps/web/test-results/ui-sweep/finance-settings-sidebar-move/.
- **Uncommitted work preserved:** Finance settings, categories/payment method API, reports, export, email, Telegram, analytics, and navigation changes plus untracked luyra-web/. Do not stage or discard unrelated work.

## Current focus

1. Review the Finance settings/report/export work in the current worktree.
2. Preserve Finance's Neon data ownership and the independent Luyra deployment configuration.
3. Keep untracked luyra-web/ until its purpose is confirmed.


## 2026-11-04 - Finance and My Apps navigation move

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04.
- **Checkout:** feat/finance-settings at a820e7b, tracking origin/feat/finance-review. HEAD includes the Luyra monthly review slice and the Finance tab layout update. No Git commit was made by the agent during this responsive review.
- **Finance tabs:** all seven destinations (Overview, Transactions, Budgets, Savings, Subscriptions, Review, Analytics) display in a 2- or 3-column grid on phones and a single row on wider screens. Every destination stays visible without horizontal scrolling.
- **Verification:** pnpm build passed; the synthetic Finance route sweep passed 7/7 pages at 320, 375, 390, 430, 768, 1024, and 1440 px with no horizontal overflow. Prettier passed for finance-nav.tsx. Screenshots are in ignored apps/web/test-results/ui-sweep/finance-tabs-grid/.
- **Review note:** the sweep used synthetic fixtures, not a real account. Existing small secondary labels remain reported by the sweep.
- **Uncommitted work preserved:** Settings Finance shortcut, analytics amount wrapping fix, navigation test updates, additional Finance settings/report/export and Telegram work, and untracked luyra-web/. Do not stage or discard these items.

## Current focus

1. Review the Finance monthly review slice on the current branch.
2. Preserve Finance's Neon data ownership and the independent Luyra deployment configuration.
3. Keep luyra-web/ until its purpose is confirmed.


## 2026-11-04 - Finance tabs responsive review

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04.
- **Checkout:** feat/finance-subscriptions at 183057f (subscription and merchant-name port). The pre-existing untracked luyra-web/ directory is preserved. No commit, push, or deploy was made for this navigation work.
- **Finance navigation:** removed the standalone Finance row from the desktop sidebar and the Finance tab from My Apps workspace tabs. Added a Finance link on Settings. The fourth mobile bottom-bar slot now opens Finance; My Apps is available from More.
- **Mobile layout fix:** analytics category rows keep KRW totals on one line and truncate long category names.
- **Verification:** navigation tests 115/115 passed; pnpm build passed. Synthetic Finance route sweep passed for Overview, Transactions, Budgets, Savings, Subscriptions, and Analytics at 320, 375, 390, 430, 768, 1024, and 1440 px (6/6). After the analytics row fix, Analytics passed again at all seven widths. The Settings Finance entry passed at 320 and 430 px. Screenshots are in ignored apps/web/test-results/ui-sweep/finance-navigation-fix/, apps/web/test-results/ui-sweep/finance-analytics-overflow-fix/, and apps/web/test-results/ui-sweep/finance-settings-entry/.
- **Review note:** the sweep reported existing 11px secondary labels on Overview, Transactions, Savings, and Analytics. It found no horizontal overflow. The review used synthetic fixtures, not a real finance account.

## Current focus

1. Owner reviews the finance-subscriptions branch work and confirms navigation placement on their account.
2. Continue preserving Finance's Neon data ownership and independent Luyra deployment configuration; no live data or deployment settings were changed here.
3. Preserve the local untracked luyra-web/ directory until its purpose is confirmed.


## 2026-11-04 - Finance navigation and mobile review

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04.
- **Merged:** PR #75, finance foundation plus savings, into `main` at `67d66ecfa6f53e82b1fa9fa7cb5814e251e9499a`. Verified on GitHub and by fetching `origin/main` and checking ancestry.
- **PR #74:** closed/marked merged by GitHub because its branch commits were included through #75. No open PRs remained at the final check. Branches were retained.
- **Review fix commit:** `2472ebeebee174cefc78d832d76a79815da9d4d9`, pushed to `feat/finance-savings` before merging.
  - Every finance query key includes the H-Space user ID; options are constructed at call time. Anonymous queries are disabled. Invalidation is account-scoped.
  - FinanceSessionBoundary remounts finance forms on account changes and hides them on sign-out. The finance HTTP client rejects account changes while acquiring credentials or awaiting responses. Late transaction saves cannot fill another account's cache.
  - Savings contribution insertion and balance increment run in one Neon HTTP transaction. The insert selects and locks the owned goal; absent/foreign goals return 404.
  - Formatted imported finance files to repository conventions. Verified 125 touched files were formatting-only; semantic edits were limited to the review fixes and their tests.
- **Verification:** latest-head Web CI succeeded (Lint & Format, Test, Build Verification, Quality Gate); 1790 tests passed in CI. Vercel preview passed. Local lint/build/format checks passed; lint has 5 existing warnings. Both review threads resolved; no unresolved threads at merge time.
- **Browser:** synthetic overview, transactions and savings at 430px/1440px all passed overflow checks against the local production build. Existing 11px labels were reported. Screenshot artifacts: `apps/web/test-results/ui-sweep/pr75-review-fixes/` (ignored). Temporary preview server on 3115 was stopped.
- **Not verified:** production rollout, real-account finance rendering, real cron execution, or live database rollback. No production env/deployment changes and no live SQL were performed in this task. PR #75 retains the owner's production configuration checklist (`FINANCE_DATABASE_URL`, `FINANCE_ACCOUNT_LINKS`, `CRON_SECRET`, Luyra cron off).
- **Checkout:** retained `feat/finance-savings` at the merged fix head. Existing untracked `luyra-web/` was preserved. This HANDOFF/history rotation is local and uncommitted.

## Current focus

1. Owner checks production configuration and real-account Finance behavior. See `docs/LUYRA_MIGRATION.md` and PR #75 for cutover/rollback boundaries; independent Luyra remains the fallback.
2. Preserve the earlier exam-script reseed follow-up and UI redesign Phases 5/6 work described in the archived snapshot at the top of `HANDOFF_HISTORY.md`.
3. Rollback is a reviewed revert of merge `67d66ec`; no schema migration was introduced by these review fixes. A code revert does not undo any later financial writes.


## 2026-11-04 - Before PR 75 review fixes and merge

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04
- **On `main` and in production:** UI redesign Phases 1–4 (#64–#67), PR #72 (iPhone 15 typography audit), and PR #71 (full 제6회 interview script). The previous snapshot is the top entry of `HANDOFF_HISTORY.md`.
- **Exam Prep script (#71):**
  - `lib/interview.ts` seeds the full 2026-09-30 Notion script ("한국에 온 후 새로 생긴 습관/취미") and adds a first outline section, `self-intro` (자기소개). `opening` is now only the topic intro.
  - The home station is kept out of the public seed on purpose (`lib/interview-content.test.ts` checks this).
  - Migration `20261104120000_reseed_habits_full_script` was **applied to the live database** on 2026-11-04, after production had deployed #71. Each `weather` draft was first saved as the version "Before full-script reseed (2026-11-04)"; then only the outline keys were cleared, so `/interview/script` refills them from the seed. Roll back from the page's Versions list.
  - Not verified: the owner's real account after the reseed (an agent can't read the live table). Open `/interview/script` and confirm 자기소개 comes first.
- **In review:** branch `chore/remove-google-calendar` holds the work that was left uncommitted after #72 merged, with `main` merged in:
  - Google Calendar integration removed: routes, callback and settings pages, hooks, `lib/server/google-calendar-*`, `UpcomingEventsCard` and `CalendarSourceFilter`. The `kori_google_calendar_integrations` table stays in the database.
  - The mobile glass fallback under reduced transparency (bottom nav and the Exam Prep section-jump menu), with `interview-audit.e2e.ts` checks.
  - Calendar/task UI tweaks, `apps/web/scripts/ui-sweep-report.mjs`, and AGENTS/security-rule updates.
  - Merge conflicts (HANDOFF files, `roadmap/page.tsx`, `ChatWindow.tsx`) were resolved to `main`'s side; those were typography and contrast lines `main` had already reviewed.
  - `interview-script-repeat.e2e.ts` now saves the `self-intro` section, the new first section, instead of `opening`.
- **Verification (this branch):** `tsc --noEmit` clean; unit tests 141 files / 1643 pass; `interview-script-repeat.e2e.ts` 3/3 pass against `next dev` on :3000.
  - Not run: the full e2e suite. An earlier session saw the calendar sticky-shell test expect `overflow: hidden/hidden` while Chrome computes `clip/hidden`; it was left unchanged.
- **Tracked test artifact:** `apps/web/test-results/playwright/.last-run.json` changes on every e2e run. Don't stage it.

## Current focus

1. The owner reviews and merges the `chore/remove-google-calendar` PR.
2. The owner checks `/interview/script` on production after the reseed.
3. Then **Phase 5** of the UI redesign: Learning, AI, Notes and Growth. The plan is in the history entry above and in the "Phase 5" section of `apps/web/docs/ui-redesign-audit.md`.

## Running the sweep

The command is in `apps/web/docs/design-system.md` §8. Use `UI_SWEEP_ROUTES=goals/overview,inbox` without a leading slash. A git worktree has no `.env.local`, so run its dev server with dummy local values for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_AUTH_API_URL`; the sweep mocks everything else.


## 2026-11-04 - UI redesign Phases 1-4 on main

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04
- **Shipped:** UI/UX redesign **Phases 1–4** of six are on `main`.
  - #64: foundation and app shell.
  - #65: Home and the Planner.
  - #66: Phase 3b, the Planner leftovers.
  - #67: Phase 4, My Apps, Settings and the H-Vault layout.
  - Also on `main`: #59, Exam Prep voice polish.
  - Production comes from Vercel's normal `main` build; no agent deploy. The production build for `1bba2d7` was **not confirmed** from the agent side (deployment status lookup is denied), so check the Vercel dashboard.
- **Phase 3b** (#66):
  - `/goals/overview` uses `DashboardCard` with inline errors (`useGoals().isError`). The roadmap entry moved to the Learning Library (`RoadmapLibraryItem`, `lib/roadmap-progress.ts`).
  - Goal-detail tabs use the underline style. The task table has 6 columns below 1280px. Rows on phones and in Plan are divider rows.
  - Inbox has divider rows, a `⋯` menu and a retry on errors (`useInbox().refetch`).
  - `--destructive-foreground` is defined.
  - `lib/goals.test.ts` now builds "today" in local time, so it no longer fails before 09:00 KST.
- **Phase 4** (#67):
  - My Apps targets are 44px on touch.
  - Settings groups are flat surfaces with real `h2`s, and one "Preferences & security" `RowList` of links. The two rows that opened Korean Coach preferences are merged into one.
  - Settings subpages demote their title to `h2`. Reminders are divider rows.
  - **H-Vault layout only:** the hero, shadows and nested boxes are gone, and `/vault` no longer overflows at 320px. Radix `Select.Value` drops `className`, so truncate from the trigger with `[&>[data-slot=select-value]]:truncate`. No change to `lib/vault-*`, `hooks/useVault`, `lib/api/vault` or `lib/csp.ts`.
- **Verification:**
  - Full unit suite: 1655/1655 on the Phase 4 branch.
  - Sweeps of every changed route at 320–1440px with no overflow.
  - Synthetic session and data only; the vault was in demo mode with fictional accounts.
  - **Not verified:** real-account states, the unlocked live vault and its dialogs, the MFA flow end to end, and touch tablets on a real device.
- **Docs:** status for each phase is in `apps/web/docs/ui-redesign-audit.md` ("Phase 3b status", and under the Phase 4 plan). The rules are in `apps/web/docs/design-system.md`.
- **Gotchas:**
  - `next dev` can miss a `globals.css` change; restart it before trusting screenshots.
  - On Windows, stopping a background `npx next dev` can leave the Next server process running on its port. Kill it by PID before starting another, or a sweep silently measures the old code.
  - This machine runs low on memory with two dev servers plus Playwright; a dev server can crash with "memory allocation … failed".
- **Open PRs:** this HANDOFF update.

## Next steps

1. The owner checks Phases 1–4 on production, especially what the sweep couldn't cover: real goals and tasks, deleting an Inbox item from the `⋯` menu, the roadmap row in Learning → Library, the merged Settings row, and the vault both unlocked and at phone width.
2. Then **Phase 5**: Learning, AI, Notes and Growth.
   - The chat composer needs a 16px input and 44px controls.
   - Fix the `/chat` mode-switcher overflow, `/interview/script`, `/history` labels, `LogFlow`, the `RecoveryOverview` badge and `CheckinCalendar` targets.
   - One tab level per page (`/vocab`, `/phrasebook`).
   - Remove the hero `h1`s on Korean Coach, Recovery, Review and practice/today.
   - Plan in the audit's "Phase 5" section.
3. **Phase 6:** a consistency pass, dark mode, a keyboard pass, and deleting dead components.

## Running the sweep

The command is in `apps/web/docs/design-system.md` §8. Use `UI_SWEEP_ROUTES=goals/overview,inbox` without a leading slash. A git worktree has no `.env.local`, so run its dev server with dummy local values for `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_AUTH_API_URL`; the sweep mocks everything else.

## 2026-11-04 - UI redesign Phase 3b in review (PR #66)

# HANDOFF

## Snapshot

- **Updated:** 2026-11-04
- **Shipped:** UI/UX redesign Phases 1–3 (PRs #64, #65) are on `main`.
- **In review:** **Phase 3b** (Planner leftovers), branch `ui/redesign-phase3b`, worked in the git worktree `E:\Fullstack\h-space-phase3b`. Status and details are in `apps/web/docs/ui-redesign-audit.md` → "Phase 3b status".
  - `/goals/overview`: every card uses `DashboardCard`, has inline error states (`useGoals` exposes `isError`), and the duplicate deadline banner is gone. The roadmap entry moved to the Learning hub's Library (`RoadmapLibraryItem`, `lib/roadmap-progress.ts`); `RoadmapTeaser` is deleted.
  - Goal detail: underline tabs like `WorkspaceTabs`. The task table has 6 columns below 1280px, and phase, key result and impact appear from `xl`. Phone and Plan rows are divider rows with one metadata line. There are no bordered rows inside cards in Plan, Progress or Schedule, and their text uses the 13px floor. `KeyResultsCard` is flattened.
  - Month view: the "add" button is visible on touch. `/goals/create`: template and custom cards are real links with nothing interactive inside.
  - Inbox: divider rows on one surface, one metadata line, Convert + reminder + `⋯` (pin, archive, delete). The error state has "Try again" (`useInbox` exposes `refetch`).
  - `--destructive-foreground` is defined, so delete-confirm buttons get readable text in both themes.
- **Verification (Phase 3b):**
  - Type-check passes and lint is clean on the changed files.
  - Unit tests: 1647/1648. The failure was `lib/goals.test.ts` "Due today" (UTC "today", fails 00:00–09:00 KST).
  - Sweep: 9 changed routes × 320/390/768/1024/1440 with no overflow, against a worktree dev server with dummy local env.
  - **Not verified:** real-account data, the Inbox delete-confirm opened from the new menu, and touch tablets on a real device.
- **Open PRs:** #59 (Exam Prep voice polish) and the Phase 3b PR.

## Current focus

1. The owner reviews and merges the Phase 3b PR.
2. Then **Phase 4**: My Apps, Vault (layout only) and Settings.
3. Small follow-up: make `lib/goals.test.ts` build "today" in local time.

## 2026-11-03 - UI redesign Phases 1–3 shipped (PRs #64, #65)

# HANDOFF

## Snapshot

- **Updated:** 2026-11-03
- **Shipping:** UI/UX redesign **Phases 1–3** of six, going to `main` for the owner's production test:
  - PR #64 (`ui/redesign-foundation`): design foundation and app shell.
  - The Phase 3 PR (`ui/redesign-phase3-planner`, stacked on #64): Home, Goals, Tasks and Calendar.
  - The owner asked for the merge to test on production. The deploy is Vercel's normal `main` build; no agent deploy.
- **Docs:** the plan, route audit, sweep logs and Phase 3 status are in `apps/web/docs/ui-redesign-audit.md`; the rules are in `apps/web/docs/design-system.md`.
- **Phase 3 changes:**
  - **Home:** the day's work comes first. The snapshot and the "Your daily space" strip are kept but moved below it, at the owner's choice. A shared `DashboardCard` frame replaces six card styles.
  - **Goals list:** fits at 320px, with one control row (the toggle moved into the sort row, owner's choice). Rows are real links with two-line titles.
  - **Tasks tab:** actions are an always-visible `⋯` menu (they were invisible on touch). Inputs are 16px, options are folded behind "More options", and there's an error state.
  - **Calendar:** the all-day overflow at 320–430px is fixed, the type floor is applied, and touch targets meet 44px.
  - **Goal detail:** the sticky bar sits above the bottom nav.
  - **`HealthBadge`:** a dot plus label.
- **Verification (Phase 3 branch):**
  - `pnpm lint`: 0 errors and 5 warnings in untouched files. `pnpm test`: 1648/1648, with 10 new tests for `GoalList` and `TodayTasksCard`. Type-check passes.
  - `shell-sticky.e2e.ts`: 11/11.
  - Sweep with the owner's tightened check and a fresh dev server: no new overflow anywhere. The 7 remaining offenders are the Phase 4–5 baseline pages.
  - Synthetic session and data only. Real-account states, dialogs and the unlocked H-Vault have **not** been visually verified.
- **Gotcha:** `next dev` can miss a `globals.css` change, for example after a `git stash pop`. If a token change doesn't show, restart the dev server before trusting screenshots. The Phase 1 + 2 after-sweep ran on stale CSS for that reason.
- **Open PR:** #59, whose latest reported Lint & Format check failed.

## Current focus

1. The owner tests Phases 1–3 on production.
2. **Phase 3b** remains: `/goals/overview`, goal-detail tabs and `GoalTaskRow` density, nested cards and the 9-column task table, Inbox cards, the month view's hover-only add button, nested interactive template cards.
3. Then **Phase 4**: My Apps, Vault (layout only) and Settings.

## 2026-11-03 - UI redesign Phase 1 + 2 (PR #64)

# HANDOFF

## Snapshot

- **Updated:** 2026-11-03
- **Branch:** `ui/redesign-foundation` (from `main` at `a19982a`). It has one local commit, which hasn't been pushed and has no PR yet.
- **Work:** UI/UX redesign, **Phase 1 (design foundation) and Phase 2 (app shell)** of six. The plan, the route-by-route audit (P0/P1/P2) and the before/after sweep results are in `apps/web/docs/ui-redesign-audit.md`. The rules are in `apps/web/docs/design-system.md`.
- **Phase 1 changes:**
  - `text-xs` is now a 13px floor, and `.app-surface-muted` is added.
  - `Card`, `Button`, `Input`, `Textarea` and `Select` no longer have drop shadows.
  - `PageHero` defaults to an `h2` with no glow or box. `PageHeader` renders an `h2`.
  - New primitives: `PageSection`, `RowList`/`InteractiveRow` and `EmptyState`, with tests.
  - **P0 fixes:** `/home` and `/goals/overview` no longer overflow at 320–768px (`minmax(0,1fr)` grid tracks). The `/home` banner title is no longer dark-on-navy.
- **Phase 2 changes:**
  - Bottom-bar, rail and sidebar-group labels go from 11px to 13px. The desktop page title goes from 14px to 16px.
  - In `WorkspaceTabs` on phones, the divider sits under the tabs.
  - The theme switch moved from the mobile header into the More sheet.
  - No route, registry, matching or Quick Switcher changes.
- **Verification:**
  - `pnpm lint`: 0 errors and 5 warnings in untouched files.
  - `pnpm test`: 1637/1638 passed in the full run. `lib/recovery-security.test.ts` failed once under load and passed alone (6/6).
  - `pnpm build` passed. `shell-sticky.e2e.ts` passed 11/11.
  - The new opt-in sweep (`tests/e2e/ui-route-sweep.e2e.ts`, `UI_SWEEP=1`) covers 48 routes × 7 widths in light mode, plus 390/1440px in dark mode. It uses a synthetic session and data, and off-machine requests are aborted. Results are in the audit's sweep log.
- **Not verified:** real-account populated states, dialogs, and the unlocked H-Vault. Signed-in screens were rendered only with synthetic data.
- **Open PR:** #59 remains open; its latest reported Lint & Format check failed.

## Current focus

The owner reviews this branch, and nothing is pushed or deployed without approval. **Phase 3 is next** (Home, Goals, Tasks) on its own branch. It covers:

- the `/goals` filter overflow at 320px
- `GoalList` two-line rows
- `TodaysTasks` row actions that work on touch
- `GoalTaskRow` and `HealthBadge`
- goal detail's second h1 and the sticky bar hidden under the bottom nav
- calendar touch targets

Its scope is listed in the audit's phased plan. Running the sweep on this machine:

```bash
cd apps/web
UI_SWEEP=1 UI_SWEEP_LABEL=after PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 \
  PLAYWRIGHT_EXECUTABLE_PATH="$LOCALAPPDATA/ms-playwright/chromium-1223/chrome-win64/chrome.exe" \
  npx playwright test ui-route-sweep --workers=1
```

Use `UI_SWEEP_ROUTES=home,goals` (no leading slash, because of Git Bash path rewriting) and `UI_SWEEP_WIDTHS=320,1440` to narrow a run. `UI_SWEEP_DARK=1` switches to the dark theme.


## 2026-11-02 - Handoff after the PR #62 merge

# HANDOFF

## Snapshot

- **Updated:** 2026-11-02
- **Branch:** `main`, synchronized with `origin/main`.
- **Merged:** PR #62 (`Make position: sticky work inside the app shell`) at `8bdfb61`. It includes sticky-positioning fixes, the direct Finance sidebar link to Luyra, and section-jump spacing beneath the sticky script title. The remote and local feature branch were deleted.
- **Verification:** PR CI passed tests, ESLint, Prettier, production build, and quality gate. `git diff --check` passed before push. The public landing, login, and registration pages rendered at 430 × 932 with no horizontal overflow or browser page errors. Signed-in screens were not reviewed because no safe test session is configured.
- **Open PR:** #59 remains open; its latest reported Lint & Format check failed.

## Current focus

Review and fix the outstanding formatting issue on PR #59 before considering its merge. H-Space links to Luyra without accessing its finance data.

## 2026-11-02 - Merge PR #62: sticky positioning and Finance navigation

# HANDOFF

## Snapshot

- **Updated:** 2026-11-02
- **Branch:** `fix/shell-sticky-positioning`; PR #62 is open against `main`.
- **Changes:** the app-shell sticky-positioning fix is committed in `3afb77e`. A Finance shortcut beside My Apps is ready to commit; it opens the separately deployed Luyra app in a new tab.
- **iPhone 15 Pro Max review:** public landing, login, and registration screens rendered at 430 × 932 CSS pixels. All had zero horizontal overflow and no browser page errors. The landing page's 27 headings appeared while scrolling. Registration needs about 54 px of vertical scrolling.
- **Limits:** signed-in screens could not be reviewed because no safe test-account session is configured. One automated portrait check timed out waiting for the login page's full load event; manual DOM-ready checks rendered it. Landscape passed. No unit tests or build were run.

## Current focus

Commit the Finance sidebar change, push it to PR #62, and merge after required checks pass. PR #59 remains open with a Prettier failure. H-Space continues to link to Luyra without accessing finance data.

## 2026-11-02 - iPhone 15 Pro Max responsive review and Finance sidebar update

# HANDOFF

## Snapshot

- **Updated:** 2026-11-02
- **Branch:** `fix/shell-sticky-positioning`.
- **In progress:** shell sticky-positioning edits are present in `AppShell`, History, Goals, Interview Script, Phrasebook, and NoteView, with `tests/e2e/shell-sticky.e2e.ts` and Playwright artifacts. Keep these edits intact.
- **Navigation change:** added a standalone Finance link beside My Apps in the global desktop sidebar and tablet rail. It reuses the existing Luyra URL and opens in a new tab. Finance remains a tab within My Apps; the mobile More sheet lists it once under All Pages.
- **Verification:** no tests or build run for the navigation change.

## Current focus

Review the sidebar Finance shortcut alongside the in-progress shell sticky-positioning work. H-Space only links to the separately deployed Luyra app; finance data and functionality remain in Luyra.


## 2026-11-02 - PR cleanup before the Finance sidebar shortcut

# HANDOFF

## Snapshot

- **Updated:** 2026-11-02
- **Branch:** `main`, synchronized with `origin/main` at `b2b360e`.
- **PR audit:** #60 passed checks, was merged, and its remote/local branch was deleted. #59 and #61 remained open because Prettier failed on `ListenRepeatPractice.tsx`, `interview.ts`, and `personal-exam-prep.ts`.
- **Preserved work:** shell-sticky edits and Playwright artifacts were saved in `stash@{1}`; a subsequently written Playwright artifact was saved in `stash@{0}`.
- **Tests:** none were run during the PR cleanup.

## Current focus

The user requested a Finance shortcut in the global sidebar. H-Space links to Luyra's separately deployed app; Luyra retains finance data and functionality.
## 2026-11-01 (b) - PR cleanup: main build fix, Spring Inbox, dashboard redesign, theme reveal merged

# HANDOFF

## Snapshot

- **Updated:** 2026-11-01
- **Branch:** `feat/theme-switch-reveal` (pull request open; not merged or deployed).
- **Current changes:** Adapted the circular theme-switch reveal from `Hen-Heang/henheang` after reading its source through GitHub MCP. H-Space retains its palette and Light / Dark / System dropdown. Changes are in `apps/web/components/theme-toggle.tsx` and `apps/web/app/globals.css`.
- **Behavior:** A 480ms circular reveal starts at the theme trigger after the dropdown closes. Reduced motion, unavailable/failed View Transitions, and unchanged resolved themes use a plain swap. CSS is scoped to theme transitions; newer selections supersede pending older callbacks.
- **Verification:** Production build passed; lint passed with 5 existing warnings. TypeScript and changed-file ESLint passed. Playwright Chromium checks at 1440x1000 and 390x844 passed for animation, menu snapshot removal, persistence, System mode, reduced motion, missing/throwing API, keyboard selection, rapid choices, overflow, and page errors.

## Current focus

Review the theme-switch animation locally. No deployment or database changes were made. Previous Luyra integration/deployment context is preserved in `HANDOFF_HISTORY.md` and `docs/ECOSYSTEM-INTEGRATION.md`.

## 2026-11-01 - Portfolio theme transition adaptation

# HANDOFF

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `integrate/luyra-finance` (local; not pushed).
- **Working tree:** Luyra imported under `apps/luyra` via a full-history Git subtree commit. H-Space My Apps catalog, workspace navigation, Quick Switcher, mobile More list, and dashboard quick access link to Luyra. Both apps remain independent deployable Next.js apps; production was not changed.
- **Verification:** H-Space lint passed with 5 existing warnings; 1,344 tests passed; production build passed; responsive Playwright passed at six viewport sizes. Changed H-Space files pass Prettier, while repository `format:check` reports 8 pre-existing files. Luyra npm lint, 130 tests, and production build passed. No database or live integration tests were run.

## Current focus

Review the Luyra migration preview and deployment configuration before switching the existing Vercel project. Keep the original Luyra repository available for rollback. Details and exact steps are in `docs/ECOSYSTEM-INTEGRATION.md`.

## 2026-10-23 (f) - Luyra ecosystem integration

# HANDOFF

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main`.
- **Working tree:** H-Space brand surfaces now use the uploaded `apps/web/public/H Space Icon.png`; Hengo Coach avatars remain on their existing art. `/account` redirects to `/settings`, whose duplicate body heading was removed.
- **Verification:** `git diff --check` passes. No tests or build run.

## Current focus

H-Space is presented as a personal workspace: six workspaces plus tools, each workspace owning its own pages as local tabs. See `HANDOFF_HISTORY.md` for prior snapshots.

## 2026-10-23 (e) - Account and logo refresh

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main`. Workspace navigation and H-Vault changes are committed.
- **Working tree:** Auth page layout changes from a concurrent session remain uncommitted.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems` (Overview, My Apps, Planner, Learning, Notes, Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal). The Vault dashboard no longer repeats its page title below the shared header.
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Auth layout update (2026-10-23)

- Login and registration now use centered responsive cards on desktop and mobile; auth flows and fields were preserved. No tests or build were run for this visual change.

## Verification (2026-10-23)

- `pnpm exec tsc --noEmit`: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 104 files, 1343 tests passed.
- Prettier and ESLint checks on changed H-Vault files: clean.
- Not run this turn: production build, e2e specs, checks with real user data.
## Next steps

- Review H-Vault with populated data; live persistence still requires approval and application of the Supabase migration.
- Pages still using `PageHero` title blocks outside the workspaces touched here (e.g. Settings, Statistics, Achievements, Review) may repeat the header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes); a pass to the flat `app-surface` style would finish the visual system.
- Carried over: Phase 3/4 of the H-Space upgrade; Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.
## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


### Changes in this session

- The legacy /account route redirects to /settings; the duplicate Settings body heading was removed because the shared shell already provides the page title.
- H-Space brand surfaces and browser/PWA icons use the uploaded apps/web/public/H Space Icon.png. Hengo Coach artwork remains unchanged. The stale app/favicon.ico was removed.

---

## 2026-10-23 (d) - Auth screen centering snapshot

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50`. Nothing committed or pushed.
- **Working tree:** uncommitted, three independent sets of changes:
  1. **H-Vault** (earlier session) — see the 2026-10-23 (a) history entry.
     **Update (2026-10-23, maintainer's decision):** H-Vault now stores an
     optional password, end-to-end encrypted in the browser. New
     `lib/vault-crypto.ts` (PBKDF2-SHA256 600k → AES-256-GCM, `v1.` envelope)
     and `lib/vault-session.ts` (in-memory key, 10-minute auto-lock);
     `password_ciphertext` column in the (still unapplied) migration, with a
     check that only accepts envelopes; master-password unlock dialog;
     copy (clipboard clears after 30s) and reveal (hides after 30s); Bitwarden
     UI removed. The unlock dialog now has a confirmed reset that clears all
     encrypted passwords while preserving account metadata, then allows a new
     master password. **CSV import** (Notion export) added: `lib/vault-import.ts`
     + `components/vault/VaultImportDialog.tsx` — parsed and encrypted in the
     browser, row-by-row review, duplicates unselected, Notes never imported,
     rows tagged `#imported`. **Platform logos** on cards: `lib/vault-brands.ts`
     (new dependency `simple-icons` 16.35, curated imports only; brand-color
     letter fallback). Details: `apps/web/docs/h-vault.md`.
  2. **Money Flow removal** (a concurrent session).
  3. **UI/UX redesign + navigation refactor** (this session), below. It
     touches `lib/navigation.ts` and the H-Vault page/test (tabs + `h2`), so
     commit it after, or together with, H-Vault.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems (Overview, My Apps, Planner, Learning, Notes, Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal).
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Verification (2026-10-23)

- `npx tsc --noEmit`: clean. `pnpm lint`: 0 errors, same 5 pre-existing
  warnings. `prettier --check` on changed files: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 100 files, 1236
  tests passed (count fell from 1250: WorkspaceFlyout/V1 suites replaced).
- `pnpm build`: passed, 128 routes (adds `/growth`).
- Scratch Playwright check against the dev server on :3000 (fictional session,
  Supabase stubbed to empty): 11 pages × 375/430/768/1024/1440 × light/dark —
  no horizontal overflow, exactly one `h1`, one active global entry + the
  right local tab everywhere; screenshots reviewed for a sample incl. the More
  sheet and collapsed sidebar.
- **Not run:** e2e specs in `tests/e2e`; any check with real user data.
- H-Vault forgotten-master-password reset UI change has not been tested yet.

## Next steps

- Review in a real session (populated data), then commit H-Vault and the
  redesign as separate commits when asked.
- Pages still using `PageHero` title blocks outside the workspaces touched
  here (e.g. Settings, Statistics, Achievements, Review) may repeat the
  header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes);
  a pass to the flat `app-surface` style would finish the visual system.
- Carried over: H-Vault migration approval; Phase 3/4 of the H-Space upgrade;
  Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.

## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


---

## 2026-10-23 (f) - Pre-validation snapshot before commit and push

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50`. Nothing committed or pushed.
- **Working tree:** uncommitted, three independent sets of changes:
  1. **H-Vault** (earlier session) — see the 2026-10-23 (a) history entry.
     **Update (2026-10-23, maintainer's decision):** H-Vault now stores an
     optional password, end-to-end encrypted in the browser. New
     `lib/vault-crypto.ts` (PBKDF2-SHA256 600k → AES-256-GCM, `v1.` envelope)
     and `lib/vault-session.ts` (in-memory key, 10-minute auto-lock);
     `password_ciphertext` column in the (still unapplied) migration, with a
     check that only accepts envelopes; master-password unlock dialog;
     copy (clipboard clears after 30s) and reveal (hides after 30s); Bitwarden
     UI removed. The unlock dialog now has a confirmed reset that clears all
     encrypted passwords while preserving account metadata, then allows a new
     master password. **CSV import** (Notion export) added: `lib/vault-import.ts`
     + `components/vault/VaultImportDialog.tsx` — parsed and encrypted in the
     browser, row-by-row review, duplicates unselected, Notes never imported,
     rows tagged `#imported`. **Platform logos** on cards: `lib/vault-brands.ts`
     (new dependency `simple-icons` 16.35, curated imports only; brand-color
     letter fallback). Details: `apps/web/docs/h-vault.md`.
  2. **Money Flow removal** (a concurrent session).
  3. **UI/UX redesign + navigation refactor** (this session), below. It
     touches `lib/navigation.ts` and the H-Vault page/test (tabs + `h2`), so
     commit it after, or together with, H-Vault.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems` (Overview, My Apps, Planner, Learning, Notes, Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal). The Vault dashboard no longer repeats its page title below the shared header.
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Auth layout update (2026-10-23)

- Login and registration now use centered responsive cards on desktop and mobile; auth flows and fields were preserved. No tests or build were run for this visual change.

## Verification (2026-10-23)

- 
px tsc --noEmit`: clean. `pnpm lint`: 0 errors, same 5 pre-existing
  warnings. `prettier --check` on changed files: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 100 files, 1236
  tests passed (count fell from 1250: WorkspaceFlyout/V1 suites replaced).
- `pnpm build`: passed, 128 routes (adds `/growth`).
- Scratch Playwright check against the dev server on :3000 (fictional session,
  Supabase stubbed to empty): 11 pages × 375/430/768/1024/1440 × light/dark —
  no horizontal overflow, exactly one `h1`, one active global entry + the
  right local tab everywhere; screenshots reviewed for a sample incl. the More
  sheet and collapsed sidebar.
- **Not run:** e2e specs in `tests/e2e`; any check with real user data.
- H-Vault forgotten-master-password reset UI change has not been tested yet.

## Next steps

- Review in a real session (populated data), then commit H-Vault and the
  redesign as separate commits when asked.
- Pages still using `PageHero` title blocks outside the workspaces touched
  here (e.g. Settings, Statistics, Achievements, Review) may repeat the
  header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes);
  a pass to the flat `app-surface` style would finish the visual system.
- Carried over: H-Vault migration approval; Phase 3/4 of the H-Space upgrade;
  Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.

## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


## 2026-10-23 (e) - Auth and sidebar snapshot before H-Vault title cleanup

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50`. Nothing committed or pushed.
- **Working tree:** uncommitted, three independent sets of changes:
  1. **H-Vault** (earlier session) — see the 2026-10-23 (a) history entry.
     **Update (2026-10-23, maintainer's decision):** H-Vault now stores an
     optional password, end-to-end encrypted in the browser. New
     `lib/vault-crypto.ts` (PBKDF2-SHA256 600k → AES-256-GCM, `v1.` envelope)
     and `lib/vault-session.ts` (in-memory key, 10-minute auto-lock);
     `password_ciphertext` column in the (still unapplied) migration, with a
     check that only accepts envelopes; master-password unlock dialog;
     copy (clipboard clears after 30s) and reveal (hides after 30s); Bitwarden
     UI removed. The unlock dialog now has a confirmed reset that clears all
     encrypted passwords while preserving account metadata, then allows a new
     master password. **CSV import** (Notion export) added: `lib/vault-import.ts`
     + `components/vault/VaultImportDialog.tsx` — parsed and encrypted in the
     browser, row-by-row review, duplicates unselected, Notes never imported,
     rows tagged `#imported`. **Platform logos** on cards: `lib/vault-brands.ts`
     (new dependency `simple-icons` 16.35, curated imports only; brand-color
     letter fallback). Details: `apps/web/docs/h-vault.md`.
  2. **Money Flow removal** (a concurrent session).
  3. **UI/UX redesign + navigation refactor** (this session), below. It
     touches `lib/navigation.ts` and the H-Vault page/test (tabs + `h2`), so
     commit it after, or together with, H-Vault.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems (Overview, My Apps, Planner, Learning, Notes, Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal).
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Auth layout update (2026-10-23)

- Login and registration now use centered responsive cards on desktop and mobile; auth flows and fields were preserved. No tests or build were run for this visual change.

## Verification (2026-10-23)

- 
px tsc --noEmit`: clean. `pnpm lint`: 0 errors, same 5 pre-existing
  warnings. `prettier --check` on changed files: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 100 files, 1236
  tests passed (count fell from 1250: WorkspaceFlyout/V1 suites replaced).
- `pnpm build`: passed, 128 routes (adds `/growth`).
- Scratch Playwright check against the dev server on :3000 (fictional session,
  Supabase stubbed to empty): 11 pages × 375/430/768/1024/1440 × light/dark —
  no horizontal overflow, exactly one `h1`, one active global entry + the
  right local tab everywhere; screenshots reviewed for a sample incl. the More
  sheet and collapsed sidebar.
- **Not run:** e2e specs in `tests/e2e`; any check with real user data.
- H-Vault forgotten-master-password reset UI change has not been tested yet.

## Next steps

- Review in a real session (populated data), then commit H-Vault and the
  redesign as separate commits when asked.
- Pages still using `PageHero` title blocks outside the workspaces touched
  here (e.g. Settings, Statistics, Achievements, Review) may repeat the
  header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes);
  a pass to the flat `app-surface` style would finish the visual system.
- Carried over: H-Vault migration approval; Phase 3/4 of the H-Space upgrade;
  Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.

## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


## 2026-10-23 (d) - Sidebar order snapshot before duplicate title cleanup

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50`. Nothing committed or pushed.
- **Working tree:** uncommitted, three independent sets of changes:
  1. **H-Vault** (earlier session) — see the 2026-10-23 (a) history entry.
     **Update (2026-10-23, maintainer's decision):** H-Vault now stores an
     optional password, end-to-end encrypted in the browser. New
     `lib/vault-crypto.ts` (PBKDF2-SHA256 600k → AES-256-GCM, `v1.` envelope)
     and `lib/vault-session.ts` (in-memory key, 10-minute auto-lock);
     `password_ciphertext` column in the (still unapplied) migration, with a
     check that only accepts envelopes; master-password unlock dialog;
     copy (clipboard clears after 30s) and reveal (hides after 30s); Bitwarden
     UI removed. The unlock dialog now has a confirmed reset that clears all
     encrypted passwords while preserving account metadata, then allows a new
     master password. **CSV import** (Notion export) added: `lib/vault-import.ts`
     + `components/vault/VaultImportDialog.tsx` — parsed and encrypted in the
     browser, row-by-row review, duplicates unselected, Notes never imported,
     rows tagged `#imported`. **Platform logos** on cards: `lib/vault-brands.ts`
     (new dependency `simple-icons` 16.35, curated imports only; brand-color
     letter fallback). Details: `apps/web/docs/h-vault.md`.
  2. **Money Flow removal** (a concurrent session).
  3. **UI/UX redesign + navigation refactor** (this session), below. It
     touches `lib/navigation.ts` and the H-Vault page/test (tabs + `h2`), so
     commit it after, or together with, H-Vault.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems (Overview, My Apps, Planner, Learning, Notes, Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal).
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Auth layout update (2026-10-23)

- Login and registration now use centered responsive cards on desktop and mobile; auth flows and fields were preserved. No tests or build were run for this visual change.

## Verification (2026-10-23)

- 
px tsc --noEmit`: clean. `pnpm lint`: 0 errors, same 5 pre-existing
  warnings. `prettier --check` on changed files: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 100 files, 1236
  tests passed (count fell from 1250: WorkspaceFlyout/V1 suites replaced).
- `pnpm build`: passed, 128 routes (adds `/growth`).
- Scratch Playwright check against the dev server on :3000 (fictional session,
  Supabase stubbed to empty): 11 pages × 375/430/768/1024/1440 × light/dark —
  no horizontal overflow, exactly one `h1`, one active global entry + the
  right local tab everywhere; screenshots reviewed for a sample incl. the More
  sheet and collapsed sidebar.
- **Not run:** e2e specs in `tests/e2e`; any check with real user data.
- H-Vault forgotten-master-password reset UI change has not been tested yet.

## Next steps

- Review in a real session (populated data), then commit H-Vault and the
  redesign as separate commits when asked.
- Pages still using `PageHero` title blocks outside the workspaces touched
  here (e.g. Settings, Statistics, Achievements, Review) may repeat the
  header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes);
  a pass to the flat `app-surface` style would finish the visual system.
- Carried over: H-Vault migration approval; Phase 3/4 of the H-Space upgrade;
  Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.

## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


# HANDOFF HISTORY

Append-only log, newest entry first. Read only the latest five entries
unless a task genuinely needs older context — this file exists so old
handoffs aren't lost, not so every session has to read all of them.

Each time `HANDOFF.md` is overwritten with new "Current focus" content, move
its old content here as a dated entry before overwriting.

---

## 2026-10-23 (c) - H-Vault reset snapshot before sidebar reorder

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50`. Nothing committed or pushed.
- **Working tree:** uncommitted, three independent sets of changes:
  1. **H-Vault** (earlier session) — see the 2026-10-23 (a) history entry.
     **Update (2026-10-23, maintainer's decision):** H-Vault now stores an
     optional password, end-to-end encrypted in the browser. New
     `lib/vault-crypto.ts` (PBKDF2-SHA256 600k → AES-256-GCM, `v1.` envelope)
     and `lib/vault-session.ts` (in-memory key, 10-minute auto-lock);
     `password_ciphertext` column in the (still unapplied) migration, with a
     check that only accepts envelopes; master-password unlock dialog;
     copy (clipboard clears after 30s) and reveal (hides after 30s); Bitwarden
     UI removed. The unlock dialog now has a confirmed reset that clears all
     encrypted passwords while preserving account metadata, then allows a new
     master password. **CSV import** (Notion export) added: `lib/vault-import.ts`
     + `components/vault/VaultImportDialog.tsx` — parsed and encrypted in the
     browser, row-by-row review, duplicates unselected, Notes never imported,
     rows tagged `#imported`. **Platform logos** on cards: `lib/vault-brands.ts`
     (new dependency `simple-icons` 16.35, curated imports only; brand-color
     letter fallback). Details: `apps/web/docs/h-vault.md`.
  2. **Money Flow removal** (a concurrent session).
  3. **UI/UX redesign + navigation refactor** (this session), below. It
     touches `lib/navigation.ts` and the H-Vault page/test (tabs + `h2`), so
     commit it after, or together with, H-Vault.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems` (Overview · Planner · Learning · Notes · My Apps ·
  Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal).
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Verification (2026-10-23)

- `npx tsc --noEmit`: clean. `pnpm lint`: 0 errors, same 5 pre-existing
  warnings. `prettier --check` on changed files: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 100 files, 1236
  tests passed (count fell from 1250: WorkspaceFlyout/V1 suites replaced).
- `pnpm build`: passed, 128 routes (adds `/growth`).
- Scratch Playwright check against the dev server on :3000 (fictional session,
  Supabase stubbed to empty): 11 pages × 375/430/768/1024/1440 × light/dark —
  no horizontal overflow, exactly one `h1`, one active global entry + the
  right local tab everywhere; screenshots reviewed for a sample incl. the More
  sheet and collapsed sidebar.
- **Not run:** e2e specs in `tests/e2e`; any check with real user data.
- H-Vault forgotten-master-password reset UI change has not been tested yet.

## Next steps

- Review in a real session (populated data), then commit H-Vault and the
  redesign as separate commits when asked.
- Pages still using `PageHero` title blocks outside the workspaces touched
  here (e.g. Settings, Statistics, Achievements, Review) may repeat the
  header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes);
  a pass to the flat `app-surface` style would finish the visual system.
- Carried over: H-Vault migration approval; Phase 3/4 of the H-Space upgrade;
  Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.

## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


## 2026-10-23 (b) - Workspace redesign snapshot before H-Vault reset

# HANDOFF

Read this file first in any new session, before exploring the repo. It is a
live snapshot, not a log—overwrite it as state changes. Older context lives in
`HANDOFF_HISTORY.md`; only open that file if you need history older than what is
summarized below.

## Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50`. Nothing committed or pushed.
- **Working tree:** uncommitted, three independent sets of changes:
  1. **H-Vault** (earlier session) — see the 2026-10-23 (a) history entry.
     **Update (2026-10-23, maintainer's decision):** H-Vault now stores an
     optional password, end-to-end encrypted in the browser. New
     `lib/vault-crypto.ts` (PBKDF2-SHA256 600k → AES-256-GCM, `v1.` envelope)
     and `lib/vault-session.ts` (in-memory key, 10-minute auto-lock);
     `password_ciphertext` column in the (still unapplied) migration, with a
     check that only accepts envelopes; master-password unlock dialog;
     copy (clipboard clears after 30s) and reveal (hides after 30s); Bitwarden
     UI removed. **CSV import** (Notion export) added: `lib/vault-import.ts`
     + `components/vault/VaultImportDialog.tsx` — parsed and encrypted in the
     browser, row-by-row review, duplicates unselected, Notes never imported,
     rows tagged `#imported`. **Platform logos** on cards: `lib/vault-brands.ts`
     (new dependency `simple-icons` 16.35, curated imports only; brand-color
     letter fallback). Details: `apps/web/docs/h-vault.md`.
  2. **Money Flow removal** (a concurrent session).
  3. **UI/UX redesign + navigation refactor** (this session), below. It
     touches `lib/navigation.ts` and the H-Vault page/test (tabs + `h2`), so
     commit it after, or together with, H-Vault.

## Current focus — workspace redesign

H-Space is presented as a personal workspace: six workspaces plus tools,
each workspace owning its own pages as local tabs.

- **Navigation layers** (`lib/navigation.ts`, registry unchanged):
  `workspaceNavItems` (Overview · Planner · Learning · Notes · My Apps ·
  Growth) + `toolNavItems` (AI Assistant · Settings) for the sidebar and
  tablet rail; `workspaceTabs` + `getActiveTab` for local tabs;
  `mobileNavItems` (Home · Plan · Learn · Apps) + `moreNavItems` +
  `browseSections` for the bottom bar and More sheet. Removed:
  `sidebarSections`, `primaryNavItems`, `isSpacesRoute`, and the V1 exports
  (`bottomTabs`, `moreGroups`, `secondaryNavItems`, …). Section labels:
  Today→Overview, Goals & Tasks→Planner, Notes & Knowledge→Notes.
- **Shell:** new `MoreSheet`, `WorkspaceTabs`, `header-trail.ts`; deleted
  `SpacesSheet` and the unmounted `WorkspaceFlyout`. Header =
  `Workspace / Page` with the only `h1`; neutral icons; "AI Assistant" is
  the visible assistant name (Hengo Coach stays internal).
- **Pages:** `/home` reordered (focus/upcoming → progress/continue → quick
  access; `LearningWidget`, `QuickAccess` new); `/growth` landing page
  (new route); `/apps` catalog with search, categories, favorites
  (`components/apps/AppsCatalog`, `lib/apps-catalog.ts`, localStorage key
  `hengo-app-favorites`); `/learn` subjects row (Korean, Software
  Engineering → Notes, AI Engineering "Not set up"); Planner/Notes/Growth/
  My Apps pages use `WorkspaceTabs` instead of title heroes.
- **Goal health fix:** a goal with no key results and every task done showed
  "Needs attention" beside a 100% bar — the engine flagged "no key results"
  as attention regardless of progress. Now `on_track` with a "mark complete
  once the outcome is reached" reason (`attention` if the deadline passed);
  never auto-`completed`. `computeListGoalHealth` is shared by the Goals
  list and Home's Active goals card (which previously showed the stored
  `health_status` column, refreshed only by the detail page).
- **Tokens:** slate neutrals + indigo `--primary` (#4F46E5 / dark #818CF8),
  flat body background, solid default `Button`.

## Verification (2026-10-23)

- `npx tsc --noEmit`: clean. `pnpm lint`: 0 errors, same 5 pre-existing
  warnings. `prettier --check` on changed files: clean.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 100 files, 1236
  tests passed (count fell from 1250: WorkspaceFlyout/V1 suites replaced).
- `pnpm build`: passed, 128 routes (adds `/growth`).
- Scratch Playwright check against the dev server on :3000 (fictional session,
  Supabase stubbed to empty): 11 pages × 375/430/768/1024/1440 × light/dark —
  no horizontal overflow, exactly one `h1`, one active global entry + the
  right local tab everywhere; screenshots reviewed for a sample incl. the More
  sheet and collapsed sidebar.
- **Not run:** e2e specs in `tests/e2e`; any check with real user data.

## Next steps

- Review in a real session (populated data), then commit H-Vault and the
  redesign as separate commits when asked.
- Pages still using `PageHero` title blocks outside the workspaces touched
  here (e.g. Settings, Statistics, Achievements, Review) may repeat the
  header title; migrate them to the same tabs/description pattern.
- Home cards still use their older card styling (shadows, nested boxes);
  a pass to the flat `app-surface` style would finish the visual system.
- Carried over: H-Vault migration approval; Phase 3/4 of the H-Space upgrade;
  Vercel Preview Supabase variables; `lib/goals.test.ts` is date-dependent.

## Notes for future sessions

- H-Vault passwords are stored **only** as browser-encrypted
  `password_ciphertext` envelopes. Never add a plaintext password path, never
  send or store the master password/key, and still no PIN, token,
  recovery-code or free-text notes field.
- The H-Vault reset clears encrypted account passwords only after explicit
  confirmation; account metadata remains. Document this consequence clearly.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.


## 2026-10-23 (a) — H-Vault

### Snapshot

- **Updated:** 2026-10-23
- **Branch:** `main` at `371fc50` (PR #28, hub navigation Phases 1–2, merged).
- **Working tree:** uncommitted. Two independent sets of changes:
  1. **H-Vault** (this session) — new files plus small edits, listed below.
  2. **Money Flow removal** (a concurrent session, not this one) — deletes
     `MoneyFlowIntegrationCard.tsx`, `lib/money-flow.ts`,
     `docs/money-flow-integration.md`, the `money-flow` project card and its
     flag, and edits the root `README.md`/`apps/web/README.md`/`CLAUDE.md`.
     H-Vault's edits to `feature-flags.ts`, `projects.ts`,
     `MyAppsSection.tsx` and `navigation.ts` sit beside those changes.
- Nothing committed or pushed.

### Current focus — H-Vault (`/vault`)

A private account directory inside My Apps: which email/username belongs to
which service. **Metadata only — not a password manager.** Bitwarden holds
every secret. Full record: `apps/web/docs/h-vault.md`.

- **Data:** `kori_vault_accounts`. Migration
  `apps/web/supabase/migrations/20261023000000_vault_accounts.sql` is
  **written, not applied** (it needs maintainer approval because the database
  is shared with Orbit). It has owner-scoped RLS per operation and a
  column-level UPDATE grant, so `user_id` can't change. RLS checks live in
  `apps/web/supabase/tests/vault_accounts_rls.sql` (local/branch only, rolled
  back). **Not run.**
- **Runtime:** `NEXT_PUBLIC_FEATURE_VAULT_LIVE` is off, so `/vault` uses the
  demo adapter (fictional data in localStorage key
  `hengo-vault-demo-accounts`) and shows a "Demo mode" banner.
- **Code:** `lib/vault.ts` (types, Zod, https-only URLs, secret-field guard,
  filtering/sorting), `lib/vault-demo.ts`, `lib/api/vault.ts` (allowlisted
  writes; Supabase + demo adapters), `hooks/useVault.ts`,
  `components/vault/*`, `app/(main)/vault/page.tsx`.
- **Integration:** `vaultItem` added to the My Apps section in
  `lib/navigation.ts` (sidebar, Spaces, Quick Switcher). There is a generic
  `h-vault` card in `lib/projects.ts`, which is public-safe (static copy).

### Verification (2026-10-23)

- `pnpm lint`: 0 errors; the same 5 pre-existing warnings.
- `pnpm --dir apps/web format:check`: passed.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test`: 99 files, 1250 tests
  passed. New: `lib/vault.test.ts`, `lib/api/vault.test.ts`,
  `hooks/useVault.test.tsx`, `components/vault/vault-dashboard.test.tsx`, plus
  H-Vault cases in `lib/navigation.test.ts`.
- `pnpm build`: passed, 127 routes (adds `/vault`).
- `tests/e2e/vault.e2e.ts`: 2/2 passed against the already-running dev server
  on :3000, using installed Chrome (`PLAYWRIGHT_BASE_URL`,
  `PLAYWRIGHT_EXECUTABLE_PATH`).
- Scratch visual check (fake fictional session, demo mode): no horizontal
  overflow at 375/430/768/1024/1440; light and dark screenshots reviewed.
- **Not run:** the SQL RLS script, and any live-Supabase path (the table
  doesn't exist yet).

### Next steps

- Maintainer decision: review and approve the H-Vault migration, run the RLS
  script on a branch or local stack, apply it, then set
  `NEXT_PUBLIC_FEATURE_VAULT_LIVE=true` locally and in Vercel.
- Commit H-Vault separately from the Money Flow removal when requested.
- Future work: a metadata-only Notion import (plan in `docs/h-vault.md`;
  Password and Notes are excluded), custom categories, and `?account=` deep
  links.
- Carried over: Phase 3 (My Apps catalog content) and Phase 4 (quality audit)
  of the H-Space upgrade; Vercel Preview Supabase variables; the retired
  Railway service; `lib/goals.test.ts` is intermittent and date-dependent.
- Known pattern, not new: the shell header renders an `h1` page title and
  pages with their own hero (Notes, H-Vault) add a second `h1`.

### Notes for future sessions

- H-Vault must never gain a password/secret/PIN/token/recovery-code field,
  column, or free-text notes. Use Bitwarden for those.
- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.
- Playwright on Windows: reuse a running dev server via `PLAYWRIGHT_BASE_URL`
  and installed Chrome via `PLAYWRIGHT_EXECUTABLE_PATH`.

---

## 2026-10-22 (b)

### Snapshot

- **Updated:** 2026-10-22
- **Branch:** `feat/hub-sidebar-nav`
- **Commits:** Phase 1 — `feat(web): turn /home into the personal daily
  dashboard`; Phase 2 — `feat(web): organize navigation into seven workspaces`
  (on top of e4f4ec6). Not pushed; no PR opened.

### Current focus — H-Space daily workspace upgrade

A four-phase plan agreed with the maintainer:

1. **Daily usability** — `/home` as a personal dashboard. **Implemented (this session).**
2. **Navigation** — seven workspaces, every route and deep link preserved.
   **Implemented (this session)** — see "Phase 2" below.
3. **Portfolio value** — richer My Apps catalog (purpose, problem, architecture,
   tech choices, challenges, status, verified links) and a clear split between
   the private dashboard and public portfolio. Not started.
4. **Engineering quality audit** — auth/RLS, AI access control and rate limits,
   error/loading states, responsive layouts, tests, CI, architecture docs. Not
   started.

Constraints from the maintainer: no new repo/app, no Spring backend, don't
rename `kori_*`/`koriai-*`/`hengo-*` persistence keys, no production schema
change without a reviewed migration plan, no private data on public pages, no
fabricated achievements.

### Phase 1 — what changed

`/home` (`apps/web/app/(main)/home/page.tsx`) now leads with the day instead
of Korean learning. Every card reads an existing query cache; no new API,
table, route, or storage key.

- **Header:** date, greeting, **Quick capture** (`openQuickCapture()`), and
  **Ask Hengo** (`askHengoItem.href`).
- **Priorities column (lg: 2/3):** `TodayTasksCard` (existing, previously
  unused on `/home`) and the new `ActiveGoalsCard`.
- **Today column:** new `UpcomingEventsCard`, new `ContinueCard`, and the
  existing `TodayHabitCheckins`.
- **Daily learning · Hengo:** `TodayMissionCard`, streak, and the three
  learning shortcuts — kept full width below the grid rather than in the side
  column, because the mission card is too wide for a one-third column.
- **My Apps** in a new `compact` mode (no intro paragraph or stack chips; the
  public landing page `/` still renders the full version). `AboutHSpace` was
  removed from `/home` at the maintainer's request — it remains on `/`.

New files:

- `apps/web/lib/home-dashboard.ts` + `.test.ts` (10 tests): `selectActiveGoals`
  (excludes completed/archived; starred → nearest target date → newest),
  `goalTaskProgress`, `upcomingEventsWindow` (local today + tomorrow),
  `selectUpcomingEvents`, `resolveRecentDestinations`.
- `components/home/ActiveGoalsCard.tsx` — shares `goalsQueryKey` with `/goals`.
  Progress shown is task completion (`taskCounts`), because `outcome_progress`
  isn't rendered anywhere else and its scale isn't established.
- `components/home/UpcomingEventsCard.tsx` — only queries Google Calendar when
  connected; otherwise shows a "Connect Google Calendar" link. Errors degrade
  to a message, never a broken card.
- `components/home/ContinueCard.tsx` — Quick Switcher recents
  (`readRecentNavIds`) via `useSyncExternalStore`; hidden with no history.

Modified: `components/home/MyAppsSection.tsx` (`compact` prop),
`app/(main)/home/page.tsx`, `apps/web/CLAUDE.md` (removed contradictory
`/home` descriptions).

### Phase 2 — what changed

- `lib/navigation.ts` registry relabelled and regrouped as **Today · Learning ·
  Goals & Tasks · Growth · Notes & Knowledge · My Apps · AI Assistant**.
  Section ids kept (stored in localStorage by last-visited tracking) except
  `history` → `apps`; `WorkspaceId` in `lib/last-visited.ts` updated to match.
  - `/history` (Korean correction history) → Learning.
  - `/timeline` → Notes & Knowledge (section href now `/notes`).
  - Ask Hengo (`/chat?mode=memory`) → AI Assistant.
  - New `appsItem` → `/apps`.
- New route `app/(main)/apps/page.tsx` renders the full `MyAppsSection`.
- `SIDEBAR_SECTION_ORDER` follows the seven workspaces; the desktop sidebar
  needed no component change.
- Mobile bottom bar and tablet rail: **Today · Goals · Learning · Notes ·
  Spaces**. Progress lost its tab and is in Spaces → Growth. Notes now lights
  across its whole section. `isSpacesRoute()` lights Spaces where no tab owns
  the route.
- `MoreNavigationSheet.tsx` was renamed (`git mv`) and rewritten as
  `SpacesSheet.tsx`, rendering `sidebarSections` plus Settings. Each nav owns its
  sheet (bottom on mobile, left on the rail). `ActiveIndicator` in `NavItem.tsx`
  is now exported for the rail's Spaces button.
- Tests: `lib/navigation.test.ts` and
  `components/layout/navigation-shell.test.tsx` updated to the new structure;
  `/apps` added to the "every previously shipped route stays reachable" guard.
- Docs: `apps/web/CLAUDE.md`, `apps/web/README.md`,
  `apps/web/docs/navigation-shell-audit.md` (dated "current" note at the top).
  `docs/HENGO_V2.md` and older audits left as historical records.
- Known minor doc drift, pre-existing: `apps/web/CLAUDE.md`'s Growth section
  still has two overlapping descriptions.

### Verification (2026-10-22)

Phase 2 (latest run):

- `pnpm lint` — 0 errors, the same 5 pre-existing warnings.
- `pnpm --dir apps/web format:check` — passed.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test` — 95 files, 1152 tests passed.
- `pnpm build` — passed, 126 routes (adds `/apps`).
- **Not run:** browser check of the Spaces sheet and tabs at 375/768/1024/1440px.

Phase 1:

- `npx vitest run lib/home-dashboard.test.ts` — 10/10 passed.
- `pnpm lint` — 0 errors, the same 5 pre-existing warnings.
- `pnpm --dir apps/web format:check` — passed.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test` — 95 files, 1149 tests passed.
- `pnpm build` — passed, 125 routes.
- **Not run:** authenticated visual check of `/home` at 375/768/1024/1440px
  (needs a dev server and a login). Playwright e2e not run.
- `lib/goals.test.ts` (previously reported failing on 2026-10-22) passed in
  this session — it is intermittent and likely date/time-of-day dependent.
  Not yet investigated.

### Next steps

- Visually review logged-in `/home` and the new navigation (Spaces sheet on
  mobile and tablet), then commit Phases 1–2 when requested.
- Optional follow-up: collapsible desktop sidebar groups (~34 rows today).
- Phase 3 audit + plan (My Apps catalog content at `/apps` + `lib/projects.ts`).
- Existing infra follow-ups: fix Vercel Preview Supabase variables; delete or
  repoint the retired Railway API service. Playwright on Windows: the
  web-server command treats `--port` as a directory and bundled Chromium is
  absent (use `PLAYWRIGHT_EXECUTABLE_PATH` with installed Chrome).

### Notes for future sessions

- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.

---

## 2026-10-22 (a)

### Snapshot

- **Updated:** 2026-10-21
- **Branch:** `main` (aligned with `origin/main` before these uncommitted edits)
- **Last commit:** 8f4e367 — `update skill with claude`
- **Working tree:** the H-Space rebrand was committed in `95db444`. One
  uncommitted follow-up (2026-10-22): an "Engineering highlights" list in
  `apps/web/components/home/AboutHSpace.tsx` — five claims, each traced to
  code: RLS via `requireUser`, Zod + `generateObject` + SSE, Ask Hengo FTS
  citations, SM-2 in `lib/srs.ts`, Vitest/Playwright/PWA push.
- **Known failing test:** `lib/goals.test.ts` > "shows 'Due today'…" fails on
  2026-10-22 with or without that change (returns "Overdue by 1d"); it passed
  on 10-21, so it looks date/timezone-dependent. Not yet investigated.

### Current focus

The application has been rebranded from Hengo to **H-Space**, with the tagline
**“My Projects. One Space.”** H-Space is presented as Hen Heang's personal
software ecosystem and engineering portfolio across learning, finance, AI
engineering, productivity, and development.

The existing Korean-learning product is preserved as **Hengo Learning**. Its
routes, Supabase data, AI APIs, authentication flow, internal `kori_*` table
prefixes, `koriai-*` storage keys, and user data were not removed or migrated.
No database, API contract, dependency, or deployment change was made.

### User-facing changes

- The public landing hero, footer, metadata, Open Graph image, PWA manifest,
  auth pages, legal-page branding, error pages, and responsive app-shell brand
  now use H-Space.
- `/home` now opens with an H-Space workspace introduction, keeps the existing
  daily mission and learning shortcuts under a labelled Hengo Learning section,
  and adds **My Apps** plus **About H-Space**.
- `components/home/MyAppsSection.tsx` renders responsive project cards from the
  typed catalog in `lib/projects.ts`.
- The catalog contains only repository-backed facts for Hengo Learning, Money
  Flow, Luyra, H-Phsar Commerce, and the developer portfolio. Live links are
  shown only where a deployment was confirmed (`money-flow.henheang.site` and
  `henheang.site`).
- `components/home/AboutHSpace.tsx` explains the portfolio purpose and current
  Next.js/Supabase/AI architecture without metrics or unsupported claims.

### Documentation and identity

- Root and web READMEs now describe H-Space and distinguish the Hengo Learning
  area.
- Root/web package names are `h-space` and `h-space-web`.
- Frontend AGENTS/CLAUDE guidance now preserves H-Space as the umbrella brand
  while retaining load-bearing legacy storage/database identifiers.

### Verification

- `pnpm lint` — passed with 0 errors and the same 5 pre-existing warnings in
  `GoalFormContainer.tsx`, `StudyPlanCard.tsx`, `lib/api/learning.ts`, and
  `lib/api/progress.ts`.
- `NODE_OPTIONS=--no-experimental-webstorage pnpm test` — 94 files and 1137
  tests passed.
- `pnpm build` — passed; Next.js generated 125 routes.
- `pnpm --dir apps/web format:check` — passed.
- `git diff --check` and `git diff --cached --check` — passed.
- `responsive-public.e2e.ts` — 9/9 passed against local Next.js using installed
  Chrome, covering landing/login at 360, 428, 768, 926, 1280, and 1440 widths,
  touch targets, registration, and real scrolling.

The first Playwright attempt exposed two local harness issues: the configured
Windows web-server command treats `--port` as a directory, and the bundled
Playwright Chromium executable is absent. The successful run started Next.js
directly and set `PLAYWRIGHT_EXECUTABLE_PATH` to installed Chrome. The test
configuration itself was not changed beyond its expected landing heading.

### Next steps

- Review the diff and commit when requested; nothing has been committed or
  pushed.
- An authenticated visual review of `/home` remains optional. Automated tests,
  build-time TypeScript validation, and public responsive browser checks pass.
- Existing infrastructure follow-ups remain separate: fix Vercel Preview
  Supabase variables and delete/repoint the retired Railway API service.

### Notes for future sessions

- Keep Hengo Learning feature names such as Hengo Coach and Ask Hengo where
  they identify the learning/assistant experience.
- Do not rename `kori_*`, `koriai-*`, or `hengo-*` persistence identifiers as a
  branding cleanup; they are load-bearing compatibility keys.
- Project card facts live in `apps/web/lib/projects.ts`; verify a repository or
  deployment before adding technical claims or a live link.
- One application remains: `apps/web`, deployed from that Vercel root.

---

## 2026-10-21 (a)

### Snapshot

- **Updated:** 2026-09-22
- **Branch:** `main` (synced with `origin/main` at the time)
- **Last commit:** f629870 — Merge pull request #25 from
  Hen-Heang/docs/handoff-post-api-removal

### Current focus

The Spring Boot backend had been removed, leaving `apps/web` as the repository's
only application. The removed `apps/api` subtree, API workflow, Maven scripts,
and API-only infrastructure remain recoverable from git history and the
untouched `Hen-Heang/hengo-api` backup repository.

Root commands and documentation had been rewired to the Next.js/Supabase app.
The app uses hosted Supabase for auth and data plus authenticated Next.js AI
route handlers; there is no separate backend service to run.

### Verification

- `pnpm test` had 1129 passes and one load-related timeout in
  `navigation-shell.test.tsx`; the same 56-test file passed by itself.
- `pnpm lint` passed with five pre-existing warnings.
- Repository scans found no stale Spring application references outside the
  migration history and the unrelated embedded `dev-learning-notes` project.

PRs #24 and #25 had been merged, and `main` was the only remaining local and
remote branch.

### Vercel follow-up

`apps/web` was linked to the existing `koriai-frontend` Vercel project. Dead
Spring/Railway environment variables were removed from Production and Preview.
Supabase variables were still Production-only, so Preview deploys remained
broken. VAPID/Telegram variables and integration-managed database variables
were deliberately left in place pending separate review.

### Open items

- Delete or repoint the old Railway service whose root was `/apps/api`.
- Copy the Supabase URL and publishable key to Vercel Preview.
- Optionally remove stale IntelliJ MCP configuration and reconcile the duplicate
  Supabase seed layout.

### Notes for future sessions

- One app remains: `apps/web`, using Next.js, Supabase, and `app/api/ai/*`.
- Hidden routes and features are not safe to delete.
- Query live Supabase before making schema claims.
- Run jsdom suites on Node 25 with
  `NODE_OPTIONS=--no-experimental-webstorage`.

---

## 2026-09-04 (b)

### Snapshot

- **Updated:** 2026-09-04
- **Branch:** `main` (aligned with `origin/main` before the handoff edits)
- **Last commit:** b232872 — Merge pull request #17 from Hen-Heang/feat/core-korean-300

### Current focus

**Account-specific Korean pattern practice was expanded in the live Hengo
Supabase project** (`dnzqgnejwyucenghugrb`) for `henheang15@gmail.com`
(`auth.users.id = 31dec390-4b91-4516-bcc0-a0f5f9045217`). No schema or
application-code change was needed because the existing Phrasebook already
supports collections, cards, speaking practice, and review progress.

A pinned collection was created idempotently:

- Collection: `직장·일상 실전 한국어 문형 22` /
  `22 Essential Work & Daily Korean Patterns`
- Collection ID: `83a5152d-c4bf-4b59-99e5-2d8cf5c0e400`
- Source key: `mentor-real-situation-patterns`
- Seed/content version: 2
- Twenty-two active, user-editable cards cover the original mentor patterns
  plus high-utility work and daily-life situations.
- Original patterns:
  - `믿기지 않을 정도로 ~`
  - `~했을 뿐이에요`
  - `~에 대해서는 잘 모르겠어요`
  - quoted clause + `~라고/다고 생각하다`
- Added workplace language: work in progress, completion estimates, blockers,
  clarification, permission, checking and following up, suggestions, respectful
  disagreement, completion reports, and polite refusal/availability.
- Added daily-life language: intentions, decided plans, past experience, things
  the learner wants to try, café ordering, exchanges/refunds, directions, and
  appointments.

Each card uses a realistic workplace prompt, romanization, English meaning,
alternate answers, usage/register guidance, vocabulary, and recall-oriented
tags. The mentor's casual `~라고 생각하니?` is retained as a variant; the
recommended workplace answer uses polite `~라고 생각하세요?`.

### Verification

- Live Auth lookup found exactly the requested account, with a recent sign-in.
- The collection is pinned and owns exactly 22 active cards in positions 0–21,
  with 22 distinct positions.
- Category distribution is 10 workplace, 8 daily-life, and 4 original mentor
  pattern cards.
- All questions are JSON objects; all answer lists are non-empty; every card has
  a recommended answer. Required Korean, romanization, English, register,
  vocabulary, and tags all passed live integrity queries.
- `kori_phrase_collections` and `kori_phrase_cards` both have RLS enabled with
  their existing per-owner policies.
- Stable per-user source keys make both the original and expanded data writes
  safe to rerun without duplicating the collection or cards.

### Working tree

- Only `HANDOFF.md` and `HANDOFF_HISTORY.md` were changed to record this live
  data update; the application source was not modified.

### Next steps

- The user can open `/phrasebook`, select the pinned collection, and start the
  built-in practice flow.
- Browser verification is still optional because no login password/session was
  provided; database shape, ownership, content, and RLS were verified directly.

### Notes for future sessions

- Two independent apps remain: `apps/web` uses Next.js/Supabase; `apps/api` is
  an imported backup and is not the live backend.
- V2 features hidden from navigation are not safe to delete.
- Query live Supabase before schema claims; the repository migration folder is
  not a complete live-schema ledger.
- Running jsdom suites on Node 25 requires
  `NODE_OPTIONS=--no-experimental-webstorage`.

---

## 2026-09-04 (a)

### Snapshot

- **Branch:** `main` (aligned with `origin/main` before handoff edits)
- **Last commit:** b232872 — Merge pull request #17 from Hen-Heang/feat/core-korean-300

### Current focus

An initial account-specific Phrasebook collection was added to live Hengo
Supabase for `henheang15@gmail.com`: `실전 한국어 문형 연습` / `Real-Situation
Korean Patterns` (`83a5152d-c4bf-4b59-99e5-2d8cf5c0e400`). It contained four
active cards based on the learner's mentor-provided patterns, was pinned, used
stable per-user source keys, and required no schema or application-code change.

The four-card version was verified for Auth ownership, JSON shape, recommended
answers, RLS, and idempotency. It was then expanded later the same day into the
22-card practical work-and-daily-life curriculum recorded in `HANDOFF.md`.

## 2026-09-03 (a)

### Snapshot

- **Branch:** `main` (aligned with `origin/main`)
- **Last commit:** 2d4106d — add new ci

### Current focus

**Supabase performance audit and RLS cleanup.** The live `hengo` project
(`dnzqgnejwyucenghugrb`, ap-northeast-2) was audited with the Supabase MCP
advisors. Performance lints went from **91 to 65**: `auth_rls_initplan` (10) and
`multiple_permissive_policies` (16) both reached zero.

One migration was applied and mirrored into the repo as
`apps/web/supabase/migrations/20260903013902_perf_rls_policy_consolidation.sql`.
It removed duplicate permissive owner policies from the four `kori_focus_*`
tables while retaining their restrictive owner guards, rewrote remaining bare
`auth.uid()` policy calls as `(select auth.uid())`, and pinned `search_path` on
`public.kori_next_reminder_run`. Access predicates and roles were preserved.

Verification found no remaining bare `auth.uid()` in the affected policies,
each focus table had four per-action policies plus one restrictive guard, and
`lib/recovery-security.test.ts` passed 6/6.

### Working tree at the time

- The migration file above was untracked and uncommitted, although already
  applied to the live database.
- The prior 616-file formatting/tooling set had landed as 2d4106d (`add new ci`).
- GitHub CLI authentication might still have been invalid; authenticated Git
  operations worked independently.

### Next steps at the time

- Commit the new migration file. *(Resolved after this snapshot.)*
- Leave the 46 unused-index and 19 unindexed-foreign-key advisories alone until
  table sizes justify revisiting them.
- Human decisions remained for `vector`/`pg_net` in `public` and leaked-password
  protection being disabled.
- Older open items remained: assess `v0/hen-heang-12e5395f`, optionally rewrite
  `apps/web/docs/navigation-shell-audit.md`, and fix the aged hardcoded date in
  `lib/learning/corrections.test.ts`.

### Notes

- The apps remain independent: `apps/web` uses Next.js/Supabase, while
  `apps/api` is an imported backup and is not the live backend.
- V2 features hidden from navigation must not be treated as safe to delete.
- The repository migration folder is not a complete live-schema ledger; query
  live Supabase before making schema claims.
- Running jsdom suites on Node 25 requires
  `NODE_OPTIONS=--no-experimental-webstorage`.

## 2026-08-31 (d)

### Snapshot

- **Branch:** `main` (aligned with `origin/main`)
- **Last commit:** 48ef886 — update new logo

### Current focus

**Repository and branch cleanup was complete.** PRs #1 through #14 were all
merged, including Hengo V2 in PR #13 and the workflow tooling in PR #14. No open
or draft PRs remained.

The remote branch list had been reduced from 19 branches to three intentional
ones: `main`, `archive/hengo-v1-2026-08-31` (V1 snapshot), and
`v0/hen-heang-12e5395f` (one unique unmerged commit touching three root-level
chat components). Sixteen merged, superseded, or duplicate remote branches were
deleted, and a stale local tracking ref for the already-deleted PR #1 branch was
pruned.

### Working tree at the time

- A pre-existing staged formatting/tooling change set of 616 files (21,253
  insertions, 9,661 deletions) covering Prettier configuration, a composite
  GitHub Action, workflow edits, package changes, and broad formatting. It was
  to be preserved and reviewed before committing.
- GitHub CLI authentication was still invalid, though authenticated Git
  operations worked.

### Next steps at the time

- Review and test the staged 616-file formatting/tooling change set before
  committing it. *(Resolved 2026-09-03: landed as 2d4106d "add new ci",
  618 files, 21,327 insertions, 9,680 deletions.)*
- Decide whether `v0/hen-heang-12e5395f` was still valuable — 215 commits behind
  `main`, but its single commit was never merged. *(Still open.)*
- Optionally rewrite `apps/web/docs/navigation-shell-audit.md`, marked
  superseded but not rewritten. *(Still open.)*
- `lib/learning/corrections.test.ts` failed on a hardcoded date aged past
  "today", pre-existing and unrelated to V2. *(Still open.)*

## 2026-08-31 (c)

### Snapshot

- **Branch:** `feat/hengo-v2-korean-focus` (8 commits ahead of `main`, not
  pushed at the time)
- **Last commit:** 1f55db3 — docs: document hengo v2 product direction

### Current focus

**Hengo V2 — focused Korean learning.** All 8 implementation phases were
complete and committed locally. `docs/HENGO_V2.md` held the full product
direction, hidden-V1 list, and architecture decisions.

### Blocked at the time

Pushing the branch and opening the PR had failed because the stored GitHub CLI
token was invalid. The intended commands after re-authentication were:

```bash
git push -u origin feat/hengo-v2-korean-focus
gh pr create --base main --head feat/hengo-v2-korean-focus \
  --title "feat: Hengo V2 focused Korean learning experience"
```

The user had asked for the PR to be prepared only, not merged automatically.

### Next steps at the time

- Push and open the PR once authentication was restored.
- Optionally rewrite `apps/web/docs/navigation-shell-audit.md`, which was
  marked superseded.
- A pre-existing `lib/learning/corrections.test.ts` test failed because its
  hardcoded date had aged past "today"; the V2 branch had not touched it.

### Notes

- The apps remain independent: `apps/web` uses Next.js/Supabase, while
  `apps/api` is an imported Spring Boot/MyBatis backup and is not the live
  backend.
- **V2 rule: hide, don't delete.** V1 routes, components, and tables remained
  available by direct URL; `primaryNavItems` in `lib/navigation.ts` controlled
  visibility.
- jsdom suites on Node 25 required
  `NODE_OPTIONS=--no-experimental-webstorage`.
- Repo tooling files were deliberately kept outside the V2 PR at that point.

## 2026-08-31 (b)

- Repo was clean on `main`, no active task. Superseded by the Hengo V2 work
  below on the same day.

## 2026-08-31 (a)

- Set up the HANDOFF.md / HANDOFF_HISTORY.md session-continuity pattern for
  this repo, adapted from a Claude Code workflow reviewed in an external
  Notion guide. No code changes.
