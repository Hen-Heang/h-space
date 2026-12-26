# Hengo V2 implementation summary (2026-12-26)

Branch `refactor/hengo-v2-simplification`, uncommitted. Companion documents:
`audit.md` (what was found), `feature-decisions.md`, `goal-progress-rules.md`,
`mcp-tool-inventory.md`, `data-integrity-report.md`,
`regression-test-report.md`, `release-checklist.md`.

## What the app is now

A personal growth dashboard with four destinations: **Home · Goals · Learn ·
Insights**. It answers: what am I focusing on, what is next, how far along am
I, what am I neglecting, and what did I learn this week. Everything else is
still there, one step away, and nothing was deleted.

## Root causes fixed

| Report                                                 | Cause                                                                                                                     | Fix                                                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| MCP says `not_started` for goals with finished tasks   | MCP read `goals.health_status`, a column with a default that nothing writes; the app derived health and never read it     | One module (`lib/goal-status.ts`) used by the app and MCP                                                                                    |
| `list_knowledge_projects` advertised, then "not found" | Notes tools were unregistered while a client kept its older tool list; the server version had not moved                   | Version 0.3.0; disabled stubs for the six withdrawn names. Not confirmed against production                                                  |
| Weekly learning minutes were zero                      | The window kept the time of day and lost part of day one; minutes mixed all features; most activity rows have no duration | Exact seven-day window in Asia/Seoul, learning-only minutes, and a `timeTracking` field that tells "no practice" from "practised, not timed" |
| Deadlines a day off                                    | Two stored date formats compared as instants in the server's timezone                                                     | Civil-day comparison in the planning timezone (`lib/goal-dates.ts`)                                                                          |
| Weekly and Evening review nearly empty                 | Day-column and timestamp sources shared one range                                                                         | `resolveRangeBounds` gives each source the right bounds                                                                                      |
| Task-only goals always "Needs attention"               | The health engine only judged key results                                                                                 | Task completion is the evidence when a goal has no key results                                                                               |
| Learning shows a four-digit backlog as the task        | Raw due counts everywhere                                                                                                 | A daily sitting: 10 words, 3 corrections, 1 speaking practice. Schedules untouched                                                           |

## What changed, by area

**Navigation and shell.** `lib/navigation.ts` relabels the four destinations,
adds `secondaryNavItems` (Finance, Memory, My Apps, the assistant), and gives
Goals two tabs (Goals · Tasks) and Insights five. The phone bar has four tabs
and no More tab; the header's avatar opens the menu. Ids, routes and deep
links are unchanged. `/insights` was added to the server-side route guard list
and the robots disallow list.

**Home.** Four sections: Current focus (`FocusGoalCard`), Today
(`TodayTasksCard`, three actions, suggestions shown separately and never
created as tasks), Learning (`LearningCard`), This week (`WeekSummary`).
Loading, empty, failed and zero are four different states in each.

**Goals.** Active · Completed · Archived filter, search, and status lines from
the shared module ("3 of 14 tasks done", "Due Feb 28, 2027 · 64 days left",
"No tasks yet").

**Learn.** Default daily cap 10 (a saved choice still wins); mission titles
use the capped number and mention the backlog once, in the reason line.

**Insights.** New `/insights`: week switcher (`?week=`), tasks completed,
learning time, Korean practice days, reviews, learning by day, goal progress,
and a three-question weekly reflection saved as one journal entry. The
numbers cover a rolling seven days; the reflection belongs to a fixed
Sunday–Saturday week (`reflectionWeek` in `lib/insights.ts`), so a later week
never finds or overwrites an earlier week's answers.

**MCP.** See `mcp-tool-inventory.md`. Optional fields added; nothing removed
or renamed.

**Apple workflow.** A Share button on the focus task: Web Share where the
browser has it, clipboard otherwise (`lib/share.ts`). It copies text and a
link. It does not sync with Reminders or any Apple app, and nothing claims it
does. A native shortcut or widget would be future work.

**Test infrastructure.** The browser specs had been unable to reach signed-in
pages since the server-side guard landed on 2026-12-10: the guard checks the
session with Supabase Auth from the Next.js server, where the specs' browser
mocks do not apply. `tests/e2e/stub-supabase-auth.mjs` is a local stand-in
that `playwright.config.ts` starts beside its dev server; it accepts only the
specs' synthetic token for the one synthetic user id and is never part of the
app. Because that dev server trusts the stand-in, the config starts it on
`127.0.0.1` only and with the database and model-provider settings blanked
(`FINANCE_DATABASE_URL`, `FINANCE_ACCOUNT_LINKS`, `VAULT_DATABASE_URL`,
`OPENAI_API_KEY`, `AI_FEATURES_ENABLED`, …), so a developer's `.env.local`
cannot give it anything real to reach. The session cookie is now
set in the browser context before the first request (`seedSessionCookie`), in
all twelve specs that sign in.

## Database, API and environment

- Database: **no change**. No migration, no SQL run, no repair.
- Internal API (`lib/api`): `insightsApi` added; `tasksApi.update` stamps
  `updated_at`; the goal query also selects each task's `status`.
- Route handlers: none added or changed.
- MCP: backward-compatible additions (see the inventory).
- Environment variables: none added or changed.

## Not done, and why

| Item                                         | Reason                                                                                                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Production data verification                 | No production access was used. See `data-integrity-report.md`                                              |
| Authorization test with two accounts         | No isolated development database in this workspace; the ownership gates are unit-tested with a fake client |
| Measured performance comparison              | Nothing was measured, so no improvement is claimed                                                         |
| Monthly review                               | Weekly numbers are only reliable from now on                                                               |
| Exact task completion dates                  | Needs an additive `completed_at` column: a proposal for the owner                                          |
| Real-device check                            | Emulated in desktop Chrome only                                                                            |
| Per-user timezone for goals                  | The app has one planning timezone (`Asia/Seoul`); a per-user setting is a separate change                  |
| Signature and expiry checks in browser specs | The stand-in checks neither, so only `proxy.test.ts` covers the guard's own token handling                 |

## Known issues

- `/growth` shows an "Insights" crumb for a moment before it redirects to
  Habits. Cosmetic.
- On a 390 px phone the five Insights tabs wrap onto a second line.
- `apps/web/AGENTS.md` still describes the session as living in
  `localStorage` and the route guard as client-side only; both changed on
  2026-12-10, before this work. Left alone as unrelated, but it misleads.
- `components/home/ActiveGoalsCard.tsx` is unused.

## Suggested commits

The work was committed as three commits (app, browser tests, documents) and
opened as PR #201. A finer split, had it been wanted:

1. `docs(hengo-v2): add the phase 0 audit`
2. `fix(goals): derive goal status in one module shared by the app and MCP`
3. `fix(goals): compare goal deadlines as civil days in the planning timezone`
4. `fix(mcp): exact week window, learning-only minutes, withdrawn-tool stubs (0.3.0)`
5. `fix(review): give timestamp and day-column sources their own range bounds`
6. `feat(learn): cap the daily sitting at 10 words and 3 corrections`
7. `feat(insights): weekly numbers and a three-question reflection`
8. `refactor(nav): four destinations — Home, Goals, Learn, Insights`
9. `feat(home): current focus, three actions, today's practice, this week`
10. `feat(goals): lifecycle filter and search`
11. `feat(share): share or copy the focus task`
12. `test(e2e): local auth stand-in so signed-in specs pass the server guard`
13. `docs(hengo-v2): rules, inventory, reports and release checklist`

## Rollback

Code only. Revert the merge (or promote the previous deployment). No database
step. Details in `release-checklist.md`.
