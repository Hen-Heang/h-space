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
