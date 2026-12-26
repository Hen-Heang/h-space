# MCP tool inventory (2026-12-26)

Server: `apps/web/lib/mcp/server.ts`, served at `/mcp`. Surface version
**0.3.0** (`MCP_SERVER_VERSION`). Registry: `lib/mcp/tools/index.ts`.
`lib/mcp/server.test.ts` fails if the advertised names and the registered
tools ever differ.

## Surfaces

| Surface      | When                           | Tools                                |
| ------------ | ------------------------------ | ------------------------------------ |
| `foundation` | No signed-in context (a probe) | `get_hengo_server_info`              |
| `read`       | Signed in, writes not granted  | foundation + the 7 read tools        |
| `read-write` | Signed in and `writeEnabled`   | all of the above + the 7 write tools |

Every data tool runs through the caller's own Supabase client, so row level
security applies; no tool takes a user id as input and no service-role key is
used. Writes pass a second, stricter gate (`lib/mcp/tools/ownership.ts`): a
write touches only a goal the caller **owns** or a task under such a goal (or
the caller's own standalone task), even where RLS would also admit a goal
member. A row the caller cannot write is answered as "not found".

No tool deletes anything. Every tool sets `destructiveHint: false`.

## Read tools

| Tool                    | Input                                                                                     | Reads                                                       | Notes                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `get_hengo_server_info` | none                                                                                      | nothing                                                     | Name, version, status, UTC time                                                                    |
| `get_today_overview`    | `limit` 1–50 (20)                                                                         | `tasks`, `goals`                                            | Today in Asia/Seoul. New optional `overdueTaskCount`                                               |
| `list_goals`            | `status` active/completed/archived/all (active), `limit` 1–50                             | `goals` + task counts, key results, stars                   | Status is derived (below)                                                                          |
| `get_goal`              | `goalId`                                                                                  | same, one goal                                              | Adds outcome fields and key results                                                                |
| `list_tasks`            | `goalId?`, `from?`, `to?` (YYYY-MM-DD), `status` open/completed/all (open), `limit` 1–100 | `tasks`                                                     |                                                                                                    |
| `get_goal_tasks`        | `goalId`, `status` (all), `limit` 1–100                                                   | `tasks`                                                     |                                                                                                    |
| `get_learning_progress` | none                                                                                      | `kori_activity_log`, `kori_vocab_cards`, `kori_corrections` | New optional `todaySession { vocab, corrections }`: the capped sitting, beside the full due counts |
| `get_weekly_progress`   | `weeksAgo` 0–52 (0)                                                                       | `kori_skill_events`, `kori_activity_log`, `tasks`           | Rewritten; see below                                                                               |

## Write tools (only with `writeEnabled`)

| Tool                    | Input                                                                  | Writes                      | Idempotent | Notes                                                        |
| ----------------------- | ---------------------------------------------------------------------- | --------------------------- | ---------- | ------------------------------------------------------------ |
| `create_task`           | `title`, `description?`, `goalId?`, dates, `durationMinutes?`, `tags?` | `tasks`                     | yes        | Returns the existing task for a repeat call                  |
| `update_task`           | `taskId` + fields to change                                            | `tasks`                     | no         | Now stamps `updated_at`                                      |
| `complete_task`         | `taskId`                                                               | `tasks`                     | yes        | Already complete → `changed: false`. Now stamps `updated_at` |
| `create_goal`           | `title`, `description?`, `targetDate?`, `status`                       | `goals` (+ `join_goal` RPC) | yes        |                                                              |
| `update_goal`           | `goalId` + fields to change                                            | `goals`                     | no         | The only way MCP completes a goal: explicit `status`         |
| `capture_reflection`    | `content`, `mood?`, `energy?`                                          | `kori_journal_entries`      | yes        |                                                              |
| `capture_korean_phrase` | `term`, `meaning`, `example?`, `category?`                             | `kori_vocab_cards`          | yes        |                                                              |

## Withdrawn tools

`list_knowledge_projects`, `list_project_notes`, `get_project_note`,
`create_knowledge_project`, `create_project_note`, `update_project_note`.

They exist only while Notes is on (`NEXT_PUBLIC_FEATURE_NOTES=true`). Notes
was retired on 2026-11-10, so they are not registered.

**The "advertised but not found" report.** A client keeps the tool list it
fetched when it connected. After the redeploy that removed these tools, a
client with the older list could still offer `list_knowledge_projects`; the
call then failed as "Tool … not found", and the server version had not moved,
so nothing told the client its list was stale. Two changes:

1. The surface version is now 0.3.0.
2. While Notes is off, each of the six names is registered as a **disabled
   stub**. It is absent from `tools/list`, and a call fails as
   "Tool … disabled" rather than "not found". The stub's handler cannot run.

This explanation fits the code and is covered by a test through the real
transport (`server.test.ts`, "withdrawn tools"). It was **not confirmed
against the production server or the client that reported it**.

## Changes in this release

All output changes are optional additions. No tool was renamed, no input
changed, and no existing field changed type.

| Tool                           | Change                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list_goals`, `get_goal`       | `healthStatus` is derived, not read from the unused `goals.health_status` column (which always held `not_started`). Added `lifecycle`, `taskProgress { state, total, completed, incomplete, percent }`, `deadline { state, targetDate, daysRemaining }`, `healthReason`, `outcomePercent`                                                                                                                                         |
| `get_weekly_progress`          | The window is seven whole days in Asia/Seoul (it used to keep the time of day and lose part of the first day). Minutes come from learning features only. Added `from`, `to`, `learningMinutes`, `practiceDays`, `vocabReviews`, `correctionReviews`, `tasksCompleted`, `timeTracking` (`none` / `untimed` / `timed`) and a `note` when activity was logged without a duration, so zero minutes is no longer read as "no practice" |
| `get_learning_progress`        | Added `todaySession`                                                                                                                                                                                                                                                                                                                                                                                                              |
| `get_today_overview`           | Added `overdueTaskCount`                                                                                                                                                                                                                                                                                                                                                                                                          |
| `complete_task`, `update_task` | Stamp `updated_at`, which dates a completion                                                                                                                                                                                                                                                                                                                                                                                      |

`healthStatus` values a client may now see: `on_track`, `attention`,
`at_risk`, `blocked`, `completed`, `not_started`. Before, it was always
`not_started`. A client that branched on that literal value will behave
differently; that is the intended correction.

## Errors

Every tool runs inside `instrumentedTool` (`lib/mcp/tools/instrument.ts`):
audit logging, rate limiting, timing and `sanitizeToolError`. Errors are short
codes and messages with no database message, SQL, token or row content. A missing row and a row the caller may not touch give the same
answer.

## Not verified

- No call was made to the production MCP endpoint.
- Authorization was tested with a fake Supabase client in unit tests
  (ownership gates, not-found shape). It was not tested with two real local
  accounts against a real database with RLS: there is no isolated development
  database in this workspace.
