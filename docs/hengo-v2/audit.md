# Hengo V2 audit (2026-12-26)

Read-only audit of the repository before the V2 simplification work. No
database was queried and nothing was deployed. Branch:
`refactor/hengo-v2-simplification`, cut from `main` at `b092da16`.

`docs/HENGO_V2.md` describes an older "Korean-only" V2 from August 2026. It is
history. This folder describes the December 2026 direction: Hengo as a personal
growth dashboard with four destinations.

## Architecture as found

- pnpm monorepo. `apps/web` is the hub (Next.js 16, React 19, TypeScript,
  Tailwind v4, shadcn/ui, TanStack Query, Vitest, Playwright). `apps/luyra` is a
  separate finance app and is not touched here.
- The browser talks to Supabase directly under RLS (`lib/api/*`). The Supabase
  project is shared with Orbit: goals and tasks use Orbit's tables (`goals`,
  `tasks`, `goal_key_results`), everything else is `kori_*`.
- Server code is limited to route handlers: `app/api/ai/*` (off by default),
  `app/api/finance/*` (Neon), `app/api/vault/*` (Neon), Notion capture, and the
  MCP endpoint `app/mcp/route.ts`.
- No Spring Boot code in this repository. `h-space-api` is a separate
  repository that this app does not call.
- MCP: `lib/mcp/*`, built on `@modelcontextprotocol/server`. A server instance
  is built per request with the caller's own Supabase token, so RLS scopes
  every query. Writes also pass an owner check (`tools/ownership.ts`), a daily
  rate limit and an audit row (`tools/instrument.ts`).

## Feature inventory

| Area                                | Routes                                                                                              | State                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Home                                | `/home`                                                                                             | Tasks today, goals list, two shortcuts                                      |
| Planner                             | `/goals`, `/goals/tasks`, `/goals/calendar`, `/goals/overview`, `/goals/[id]`, `/inbox`, `/roadmap` | Working                                                                     |
| Learning                            | `/learn`, `/vocab`, `/korean-coach` plus sub-pages                                                  | Working; Speak hidden while AI is off                                       |
| Growth                              | `/growth/habits`, `/growth/journal`, `/growth/recovery/*`, `/progress`                              | Working, reached only through More                                          |
| Finance                             | `/finance/*`                                                                                        | Working, a primary tab today                                                |
| Memory, My Apps, H-Vault, Ask Hengo | `/ask-hengo/memories`, `/apps`, `/vault`, `/chat`                                                   | Secondary                                                                   |
| Settings                            | `/settings/*`                                                                                       | Sidebar row, header icon, profile menu, More sheet                          |
| MCP                                 | `/mcp`                                                                                              | 1 foundation tool, 7 read tools, 7 write tools, 6 notes tools behind a flag |

Navigation today is Overview · Planner · Finance · Learning plus a Settings row;
phones have four tabs plus More. `lib/navigation.ts` is the single source and is
cleanly layered (registry, sidebar layer, tab layer, mobile layer), so the V2
change is a data change, not a shell rewrite.

## Confirmed issues

### 1. MCP reports every goal as `not_started`

`goals.health_status` is a stored column with default `'not_started'`
(`supabase/migrations/20260723020000_goal_outcomes_v2.sql:24`). Nothing in the
app writes it. The web UI never reads it: the Goals list, Home and the reviews
compute health live with `computeListGoalHealth` (`lib/goal-health.ts`).
`lib/review.ts:28-34` already documents this.

Two readers still return the stored column:

- `lib/mcp/tools/goals.ts:86,100` (`healthStatus`, `healthReason`) — this is the
  behaviour seen in ChatGPT and Claude: 25/25 tasks done, health `not_started`.
- `lib/server/memory-retrieval.ts:122,218` — puts the stale value into the
  Ask Hengo prompt context.

Root cause: two code paths for one concept, one of them reading a column that
was never populated. No data is wrong; the task counts were always correct.

### 2. Health is one label for three different things

`computeGoalHealth` mixes lifecycle (completed), task activity and deadline
pace. For a goal without key results it returns `attention` ("No key results
defined yet") whenever a task is open, regardless of progress or deadline. A
goal at 1 of 14 and a goal at 13 of 14 read the same.

### 3. Goal dates are not timezone-safe on the server

`computeGoalHealth` and `calculateGoalDeadlineInfo` compare `parseISO(target)`
with `new Date()`. In the browser that is the user's day. On the MCP server
(UTC) "today" lags Seoul by nine hours, so a deadline that passed at midnight
in Seoul is not overdue until 09:00. `target_date` is also written two ways:
the web form stores a local-midnight timestamp, MCP stores `YYYY-MM-DD`.

### 4. `list_knowledge_projects` advertised but "not found"

The six project-knowledge tools are registered only while
`NEXT_PUBLIC_FEATURE_NOTES=true` (`lib/mcp/tools/index.ts:36`). Notes was
retired on 2026-11-10, and the flag is inlined at build time. The server builds
`tools/list` and the call registry from the same list per request, and
`lib/mcp/server.test.ts` asserts they match, so the server cannot advertise a
tool it does not register.

Root cause: a client that connected before the redeploy kept its cached tool
list. Two things made that hard to notice:

- `MCP_SERVER_VERSION` stayed `0.2.0` when the tool set shrank, although its
  own comment says it moves when the tool set changes.
- The SDK's generic "Tool … not found" gives the client no hint that the tool
  was withdrawn on purpose.

This could not be confirmed against production from here (no deploy access was
used). The code path leaves no other explanation.

### 5. `get_weekly_progress` under-counts and measures the wrong thing

- `windowStart` keeps the current time of day (`weekly-progress.ts:51`), so
  rows from earlier on the oldest of the seven days are never fetched.
- It sums `kori_activity_log.duration_ms` across every feature, so time in
  Inbox, Habits or Recovery counts as "minutes practiced".
- Most rows carry `duration_ms = 0`: `useLogActivity` writes a zero-duration
  row per action, and only `useSessionTimer` writes real time, on unmount, with
  sessions under five seconds dropped and tab closes lost.

So "0 minutes" can mean no activity, or activity that only produced zero rows.
The tool cannot tell the two apart today.

### 6. Weekly and Evening review read almost nothing

`WeeklyReview.tsx:26-30` and `EveningReview.tsx:18-19` pass `YYYY-MM-DD`
strings to `useTimeline`, whose activity, journal and manual-activity queries
compare them with timestamps. `created_at <= '2026-12-26'` ends at 00:00, so
the last day of the week is dropped, and Evening's window is zero wide.

### 7. Tasks have no completion timestamp

`tasks` has `completed` and `status` but no `completed_at`. "Completed this
week" is bucketed by `end_date` (the due date). `updated_at` is used as a proxy
in three places, but the app does not set it on completion.

### 8. Learning backlog reads as one large number

Home shows "Review flashcards · N due" with the raw backlog. The mission step
titles quote the raw backlog too. Caps exist (`REVIEW_BATCH_SIZE` 20, a
per-device daily cap) but are not what the user sees first. Corrections have no
count-only query and no cap.

### 9. Smaller findings

- MCP `computeStreak` is strict; the UI forgives one missed day a week.
- `progressApi.getDashboard` uses a rolling 168 hours for "this week" and
  seven local calendar days for the chart, so the two can disagree.
- `useVocab` loads the whole vocabulary (pages of 1000) on `/learn` and
  `/vocab`. Home does not use it.
- Unused after earlier merges: `components/review/ReviewTabs.tsx`,
  `components/learn/ContinueCard.tsx`, `components/learn/TodayPlanList.tsx`,
  `components/phrasebook/StudyModeTabs.tsx`, `lib/learning/hub.ts`.
- Review grading has no idempotency key; a retry after a lost response can
  apply a rating twice. Not changed in this milestone (see remaining issues).

## Data safety

- No schema change is needed for anything in this milestone.
- Nothing here writes to production. Tests use fakes; browser checks mock
  Supabase REST.
- Risky if done carelessly, and therefore not done: backfilling
  `goals.health_status`, adding `tasks.completed_at`, changing SRS scheduling,
  renaming nav ids (stored in localStorage), moving routes without redirects.

## Recommended changes

1. One pure module for goal status (`lib/goal-status.ts`): lifecycle, task
   progress and deadline as three separate answers, with civil dates in the
   planning timezone. The UI and MCP both call it.
2. MCP: derive health, add the three status fields, fix the weekly window,
   split learning minutes from other time, bump the surface version, answer a
   withdrawn tool with a clear message.
3. Navigation: Home · Goals · Learn · Insights. Finance, Memory, My Apps and
   Settings move to the account menu. Every route stays.
4. Home: one focus goal, three actions, capped practice counts, this week.
5. Insights: a new `/insights` page from existing data, plus a three-question
   weekly reflection saved to the existing journal table.
6. Fix the review date windows.

## Files expected to change

- `lib/goal-status.ts` (new), `lib/goal-health.ts`, `lib/home-dashboard.ts`,
  `lib/navigation.ts`, `lib/review.ts`, `lib/insights.ts` (new)
- `lib/mcp/server.ts`, `lib/mcp/tools/{goals,index,weekly-progress,learning-progress,today-overview}.ts`
- `lib/server/memory-retrieval.ts`
- `components/layout/*`, `components/home/*`, `components/insights/*` (new),
  `components/review/*`
- `app/(main)/home/page.tsx`, `app/(main)/insights/page.tsx` (new)
- Tests beside each of the above; `AGENTS.md` and `HANDOFF.md`

## Regression risks

- `lib/navigation.test.ts` and `components/layout/navigation-shell.test.tsx`
  pin the current nav shape and need deliberate updates.
- e2e specs under `tests/e2e/` reference Planner, Finance and More.
- Any client that parsed `healthStatus: "not_started"` for an active goal now
  gets the derived value. The field name and type are unchanged.
