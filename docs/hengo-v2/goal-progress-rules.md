# Goal progress rules (2026-12-26)

One module answers "how is this goal doing?" for both the web app and the MCP
tools: `apps/web/lib/goal-status.ts` (`summarizeGoalStatus`). It is pure: no
database, no React, and the clock is passed in. Tests:
`lib/goal-status.test.ts`, `lib/goal-health.test.ts`,
`lib/mcp/tools/reliability.test.ts`.

## Three separate facts

A goal's state is three independent answers. They are never folded into one
word.

| Fact          | Question                                | Values                                                                   |
| ------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| Lifecycle     | What did the owner decide?              | `active`, `completed`, `archived`                                        |
| Task progress | How many of its tasks are done?         | `no_tasks`, `not_started`, `in_progress`, `all_done`                     |
| Deadline      | Where is today against the target date? | `no_deadline`, `upcoming`, `on_track`, `at_risk`, `overdue`, `completed` |

### Lifecycle

- Comes only from `goals.status`. Anything that is not `completed` or
  `archived` is `active`.
- **A goal is never completed automatically.** Finishing every task leaves it
  `active` with task progress `all_done`. Only the owner (or an explicit
  `update_goal` call) completes a goal.
- A goal marked `completed` is complete whatever its tasks say.

### Task progress

- `total` = every task row with this `goal_id`. `completed` = those with
  `completed = true`. The task model has no subtasks, archived tasks or soft
  delete, so nothing is excluded or counted twice. A blocked task is an open
  task.
- `percent = round(completed / total × 100)`, clamped to 0–100.
- `total = 0` gives `no_tasks` and `percent = null`. The UI shows **"No tasks
  yet"**, never 0%.
- `completed = 0` → `not_started`; `completed = total` → `all_done`; otherwise
  `in_progress`.

### Deadline

Dates are compared as **civil days in the planning timezone** (`Asia/Seoul`,
`APP_TIMEZONE`; there is no per-user timezone setting for goals yet). A
`target_date` is stored two ways (the web form saves local midnight as a
timestamp, MCP saves `YYYY-MM-DD`); `lib/goal-dates.ts` reads both as the same
day.

| State         | When                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------ |
| `completed`   | Lifecycle is `completed`                                                                   |
| `no_deadline` | No target date, a goal marked "no duration", or an archived goal                           |
| `overdue`     | Today is after the target day (`daysRemaining < 0`). The target day itself is not overdue  |
| `upcoming`    | A deadline ahead, but no evidence to judge pace (no tasks and no key results, or no start) |
| `at_risk`     | Progress is more than 25 points behind the share of time used                              |
| `on_track`    | Otherwise                                                                                  |

Pace: `expected = days since start / days from start to target × 100`;
`deficit = expected − progress`. Progress is the key-result outcome when the
goal has key results, and task percent when it does not. Start is
`metadata.start_date`, else `created_at`.

## Health badge

The single badge on goal rows (`lib/goal-health.ts`) is kept. It is derived at
read time from the same inputs. Priority: explicit completion, then the most
severe of deadline, pace (more than 10 behind = "Needs attention", more than
25 = "At risk"), overdue high-impact tasks and inactivity, then a plain
progress answer. A goal with tasks but no key results now gets a real answer
from its tasks; before, every such goal read "Needs attention".

## The `not_started` report

**Cause.** `goals.health_status` is a column with the default `not_started`
that no code path ever writes. The web app has always derived health and
ignored the column; the MCP tools (`list_goals`, `get_goal`) and the
assistant's memory retrieval read the column. So MCP said `not_started` for a
goal the app showed as in progress.

**Fix.** MCP now calls `summarizeGoalStatus`, so `healthStatus` is derived,
and the response also carries `lifecycle`, `taskProgress`, `deadline`,
`healthReason` and `outcomePercent` (all optional additions). Memory retrieval
no longer selects the column. `reliability.test.ts` asserts the UI helper and
the MCP response agree for the same rows.

**Stored values.** The column still holds its default. Nothing reads it, so
**no data repair is needed and none was run**. If the owner ever wants the
column to match, that is an `update` on a shared production table and needs
explicit approval; the safer choice is to leave it unread.

## Completion dates

`tasks` has no `completed_at`. "Completed this week" is counted by
`updated_at` on rows with `completed = true`, and every task write (web and
MCP) now stamps `updated_at`.

Known limits:

- A task completed before this change is dated by whatever last touched it.
- Editing an already-completed task moves its date to the edit.
- The count follows row level security, so a task finished by another member
  of a goal shared with you counts in your week too.

An exact date needs an additive `completed_at` column: a proposal, not done.

## Current focus (Home)

`selectFocusGoal` (`lib/home-dashboard.ts`) picks one active goal: starred
first, then goals with actionable tasks, then the soonest task due, then the
nearest target date, then newest. No new database field.
