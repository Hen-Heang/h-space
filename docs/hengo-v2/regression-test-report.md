# Hengo V2 — regression test report

Run on 2026-12-26 on branch `refactor/hengo-v2-simplification`, on one Mac,
against local servers only. No test touched the production database and no
production data was read. Every browser test used a synthetic user and
in-memory rows.

## Summary

| Area                    | Passed | Failed | Blocked | Not Run |
| ----------------------- | ------ | ------ | ------- | ------- |
| Goals (G01–G17)         | 17     | 0      | 0       | 0       |
| Learning (L01–L10)      | 5      | 0      | 1       | 4       |
| MCP (M01–M17)           | 15     | 0      | 1       | 1       |
| UI regression (U01–U20) | 15     | 0      | 0       | 5       |

Suite totals behind those rows:

| Suite                                         | Result                                            |
| --------------------------------------------- | ------------------------------------------------- |
| Unit and component tests (`vitest run`)       | 280 files, 3,049 passed, 0 failed                 |
| Type-check (`tsc --noEmit`)                   | passed                                            |
| Lint (`pnpm lint`)                            | 0 errors, 5 warnings (none in files changed here) |
| Production build (`pnpm build:web`)           | passed (before the last three label edits)        |
| Daily workflow, 375 / 430 / 1440 px (opt-in)  | 35 passed, 0 failed, 4 skipped by design          |
| Layout sweep, light (opt-in)                  | 15 routes × 7 widths passed, no sideways scroll   |
| Layout sweep, dark (opt-in)                   | 6 routes × 3 widths passed                        |
| Default Playwright suite (240 tests)          | 60 passed, 18 failed, 162 skipped                 |
| …after fixing the three caused by this change | those three pass; **15 still fail** (see below)   |

The layout sweeps were run before the last review fixes
(`TodayTasksCard`, `LearningCard`, paged week read) and the three label edits;
the daily workflow spec and the unit suite were rerun after them.

## The 15 browser tests that still fail

All 15 are in screens this work did not change (`git diff main` is empty for
`components/interview`, `components/phrasebook`, `components/learn`,
`components/ai/MessageAnalyzer.tsx` and their pages).

| Spec                           | Failing | What it waits for                                                         |
| ------------------------------ | ------- | ------------------------------------------------------------------------- |
| `interview-audit.e2e.ts`       | 1       | "Check my answer" button                                                  |
| `interview-home.e2e.ts`        | 3       | "Mock interview" heading, "Practice" radio, "Start practice interview"    |
| `interview-mock.e2e.ts`        | 1       | "Start practice interview"                                                |
| `interview-speaking-ux.e2e.ts` | 1       | "Check my answer"                                                         |
| `work-korean.e2e.ts`           | 9       | "Practice the work message" link, Phrasebook search, the message analyzer |

Likely cause, not confirmed test by test: these screens are AI-only (hidden
while `AI_FEATURES_ENABLED` is off, which the test server enforces) or were
moved behind redirect stubs on 2026-12-10/11. One of the texts ("Practice the
work message") no longer exists anywhere in the app. On `main` these specs
cannot get past sign-in at all since the 2026-12-10 move of the session to a
cookie, so they were already red; this branch's cookie fix only lets them reach
the page. They were not rerun on `main` after that fix.

The three failures that _were_ caused by this change and are fixed:
`interview-audit` expected five bottom tabs (now four, twice), and
`finance-overview` expected a top-bar assistant link.

`ask-hengo-entry` tests 2–7 now skip, with a stated reason, while AI is off.
They were **not run with AI on**.

## Goals

All in `lib/goal-status.test.ts` unless noted. All pass.

| ID  | Case                                 | Test                                                            |
| --- | ------------------------------------ | --------------------------------------------------------------- |
| G01 | No tasks                             | "no percentage and reads 'not started'"                         |
| G02 | 0 of 10                              | not started, 0%                                                 |
| G03 | 1 of 14                              | in progress, 7%                                                 |
| G04 | 5 of 10                              | 50%                                                             |
| G05 | 10 of 10                             | 100%, goal still active                                         |
| G06 | Ongoing goal, all current tasks done | stays active                                                    |
| G07 | Manually completed                   | complete whatever the tasks say                                 |
| G08 | Archived                             | archived, no deadline health                                    |
| G09 | Overdue deadline                     | overdue with days counted                                       |
| G10 | No deadline                          | "no deadline", not "on track"                                   |
| G11 | Reopened task                        | percentage moves                                                |
| G12 | Added task                           | percentage moves                                                |
| G13 | Archived / deleted tasks             | every task row counts once (the model has no archived tasks)    |
| G14 | Blocked tasks                        | a blocked task is an open task                                  |
| G15 | Parent / child tasks                 | every task row counts once (the model has no subtasks)          |
| G16 | Asia/Seoul date boundary             | four boundary cases                                             |
| G17 | UI and MCP agree                     | `lib/mcp/tools/reliability.test.ts`; also daily workflow A2 / D |

## Learning

| ID  | Case                          | Result  | Evidence                                                                  |
| --- | ----------------------------- | ------- | ------------------------------------------------------------------------- |
| L01 | Existing vocabulary reachable | Blocked | Needs a read of production. Locally `/vocab` renders in the sweep.        |
| L02 | Daily session limits          | Passed  | `lib/insights.test.ts` (planPracticeSession), `lib/vocab-queue.test.ts`   |
| L03 | Review completion persists    | Not Run | The review write path was not changed; no browser test grades a card.     |
| L04 | Scheduling preserved          | Passed  | `lib/srs.ts` untouched; `lib/srs.test.ts` (18 tests)                      |
| L05 | Duplicate submission          | Not Run |                                                                           |
| L06 | Nothing due                   | Passed  | `lib/insights.test.ts`, `components/home/home-sections.test.tsx`          |
| L07 | Large collection              | Passed  | `lib/insights.test.ts`; sweep with 1,810 synthetic cards shows "10 words" |
| L08 | Korean and Khmer rendering    | Not Run | Korean text renders in the sweep fixtures; Khmer was not checked.         |
| L09 | Weekly learning calculation   | Passed  | `lib/insights.test.ts` (summarizeWeekActivity)                            |
| L10 | Existing correction history   | Not Run | `/progress` renders in the sweep; the correction list was not asserted.   |

## MCP

Handler-level tests with a fake Supabase client. Nothing here called the
deployed server.

| ID  | Case                        | Result  | Evidence                                                                                                                                     |
| --- | --------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| M01 | Tool discovery              | Passed  | `lib/mcp/server.test.ts` (tools/list, three surfaces)                                                                                        |
| M02 | Advertised = registered     | Passed  | `server.test.ts` (instructions match the registered tools)                                                                                   |
| M03 | Today overview              | Passed  | `reliability.test.ts`                                                                                                                        |
| M04 | List goals                  | Passed  | `reliability.test.ts`, `tools/index.test.ts`                                                                                                 |
| M05 | Goal task counts            | Passed  | `reliability.test.ts`                                                                                                                        |
| M06 | Weekly progress             | Passed  | `reliability.test.ts` (five cases)                                                                                                           |
| M07 | Learning progress           | Passed  | `reliability.test.ts`                                                                                                                        |
| M08 | Knowledge project listing   | Passed  | `server.test.ts`: a stale client gets "disabled", not "not found". Not checked against the deployed server.                                  |
| M09 | Task creation               | Passed  | `tools/index.test.ts` (ownership refusal, retry dedupe)                                                                                      |
| M10 | Task update                 | Not Run | No handler test for `update_task`.                                                                                                           |
| M11 | Task completion             | Passed  | `tools/index.test.ts` (idempotent)                                                                                                           |
| M12 | Invalid input               | Passed  | `server.test.ts` (malformed goalId rejected before the handler)                                                                              |
| M13 | Missing resource            | Passed  | `reliability.test.ts` (error behind a reference id), `tools/index.test.ts`                                                                   |
| M14 | Authentication, ownership   | Blocked | Handler checks pass (`auth.test.ts`, `tools/index.test.ts`); a test with two real accounts needs an isolated database, which does not exist. |
| M15 | Response compatibility      | Passed  | `reliability.test.ts` (0.2.0 shape still validates)                                                                                          |
| M16 | Timezone consistency        | Passed  | `reliability.test.ts`, `lib/insights.test.ts`                                                                                                |
| M17 | Retry, duplicate protection | Passed  | `tools/index.test.ts` (create dedupe, complete idempotent)                                                                                   |

## UI regression

Browser checks with the synthetic account (`daily-simplify.e2e.ts`,
`ui-route-sweep.e2e.ts`) plus component tests. Chrome only, emulated
viewports; no WebKit and no real device.

| ID  | Case                      | Result  | Evidence                                                              |
| --- | ------------------------- | ------- | --------------------------------------------------------------------- |
| U01 | Login                     | Not Run | `signed-in-journey` needs the real throwaway account's password.      |
| U02 | Logout                    | Not Run | Same.                                                                 |
| U03 | Session restoration       | Passed  | Workflow A / A2 reload and stay signed in (synthetic session).        |
| U04 | Home                      | Passed  | Sweep, workflow A / E, component tests                                |
| U05 | Goals                     | Passed  | Sweep, workflow A / D                                                 |
| U06 | Goal details              | Passed  | Workflow A2 / D                                                       |
| U07 | Task completion           | Passed  | Workflow A / A2                                                       |
| U08 | Learn                     | Passed  | Sweep, workflow E                                                     |
| U09 | Flashcards                | Not Run | The session page opens (workflow E); no card was graded.              |
| U10 | Insights                  | Passed  | Sweep (`/insights`, `/insights?week=1`); saving a reflection not run. |
| U11 | Settings                  | Passed  | Sweep, workflow E                                                     |
| U12 | Dark mode                 | Passed  | Dark sweep                                                            |
| U13 | Light mode                | Passed  | Light sweep                                                           |
| U14 | Hidden feature visibility | Passed  | `lib/navigation.test.ts`, workflow E, `ask-hengo-entry` test 1        |
| U15 | Existing deep links       | Passed  | Workflow E2, `app/(main)/legacy-redirects.test.ts`                    |
| U16 | Browser refresh           | Passed  | Workflow A / A2 / F2                                                  |
| U17 | Back navigation           | Not Run |                                                                       |
| U18 | Mobile keyboard           | Not Run | Emulation has no soft keyboard.                                       |
| U19 | Empty states              | Passed  | Workflow F / F2, component tests                                      |
| U20 | Error states              | Passed  | Component tests only (`home-sections.test.tsx`); not in a browser.    |

Viewports covered by the sweep: 375×812, 390×844, 430×932, 768×1024, 1280×800,
1440×900, 1920×1080.

## Not done

- Production data verification — see `data-integrity-report.md` (pending).
- Performance comparison — not measured; no improvement is claimed.
- The assistant tests with AI switched on.
- A complete rerun of the default Playwright suite after the last three spec
  fixes; only the two affected spec files were rerun.

## How to rerun

```bash
cd apps/web
npx vitest run
PLAYWRIGHT_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  npx playwright test --workers=1
DAILY_SIMPLIFY=1 npx playwright test daily-simplify --workers=1
UI_SWEEP=1 UI_SWEEP_LABEL=check npx playwright test ui-route-sweep --workers=1
```

The Playwright config starts a local stand-in for the sign-in service and a
dev server bound to this machine, with the database and AI settings blanked.
