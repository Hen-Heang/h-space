# HANDOFF

## Snapshot

- **Updated:** 2026-12-10.
- **`main` at `fd0fdb1`** (#172 landing hub, #173 hide AI buttons while API AI is off).
- **Screen merge plan (owner request, 2026-12-10):** fewer duplicate screens, so each job has one home. No feature is removed; existing components are composed into fewer pages. One branch and one draft PR per workspace, in this order, each waiting for the owner's review:
  1. **Learning — `refactor/merge-learning` (this PR).**
  2. Growth — `refactor/merge-growth`: Progress tabs, one Reflect journal, `/growth` → Habits, Recovery in 3 screens.
  3. Planner — `refactor/merge-planner`: Tasks List/Calendar + Unsorted inbox, Overview into Home, Roadmap view, goal Plan+Schedule tab.
  4. Finance — `refactor/merge-finance`: Insights this/last month, Recurring filter.
  5. Memory — `refactor/merge-memory`: one Memory page; `/chat?mode=corrections` → Library › Mistakes.
- **Learning (this PR): 7 tabs → 3.**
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

1. **Review the Learning PR**, then start Growth on `refactor/merge-growth`.
2. **Learning follow-ups (owner decisions):**
   - Learning still lands on Library (`/vocab`); Today is the first tab. Should Today be the landing page?
   - Unused after this PR, not deleted yet: `components/learn/ContinueCard.tsx`, `components/learn/TodayPlanList.tsx`, `components/phrasebook/StudyModeTabs.tsx`, `lib/learning/hub.ts` (only used by those two cards).
   - The Phrasebook's own "Start review" card still sits inside the Phrases chip, beside the words queue. Merging the two review queues needs a design.
3. Pick one Finance source of truth (read-only `select max(updated_at) from finance_transactions;` on Neon `luyra` first).
4. **Owner decisions carried over:** database migrations one at a time (SEC-RPC-1 first, needs Orbit's OK); the 14-row test-account cleanup; the retired Notes, archive and Google Calendar data; `RESEND_FROM_EMAIL` in Vercel; delete leftover `E:\Fullstack\h-space-*` folders and merged remote branches.
5. **Carried over:** the ChatGPT-practice acceptance test; MCP for ChatGPT after containment R1 to R3; H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`); Auth V2 owner decisions.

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
