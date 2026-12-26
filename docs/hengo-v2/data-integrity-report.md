# Data integrity report (2026-12-26)

## Summary

- **No production data was read, changed or verified in this work.** No SQL
  was run against Supabase or Neon, and no migration was written or applied.
- **No schema change.** No table, column, index, policy, function or RPC was
  added, renamed or removed.
- **No data repair was run**, and none is needed for the fixes here: the
  wrong values were in a column that is no longer read.
- Production verification is **PENDING**. Passing local tests is not evidence
  about production data.

## What the code now writes differently

These are the only changes to what the app writes. Each uses an existing
column.

| Write                                                                                           | Before         | After                                                                                                                    | Risk                                                                                                 |
| ----------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `tasks.updated_at` on a task update (web `tasksApi.update`; MCP `update_task`, `complete_task`) | Not always set | Set to the time of the write                                                                                             | Low. Same column, same type. Orbit shares the table; a fresher `updated_at` is what the column means |
| Weekly reflection (Insights)                                                                    | not available  | One `kori_journal_entries` row per week, tagged `weekly-reflection`, created or updated only when the owner presses Save | Low. Uses the journal's existing API and RLS                                                         |
| Daily review cap (browser `localStorage`)                                                       | default 20     | default 10; a saved choice still wins                                                                                    | None for stored data. Changes how many due cards are offered, not when any card is due               |

Nothing else writes differently. In particular:

- No vocabulary card, correction, review event or SRS schedule is touched by
  the new caps. A card left out of today's sitting stays due.
- Hiding a feature removed no rows. Finance, Vault, Memory, Notes, Inbox and
  Recovery data are untouched.
- No goal is completed, archived or re-dated by any new code path.

## What the code now reads differently

| Read                                   | Change                                                                                                                                                                                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `goals.health_status`, `health_reason` | No longer read (MCP, memory retrieval). The web app never read them                                                                                                                                                                                                                   |
| Goal task counts                       | The goal query now also selects each task's `status`                                                                                                                                                                                                                                  |
| Week numbers (paged)                   | The activity rows are read page by page (`collectPages`), because one response is capped at 1,000 rows by default. New read-only queries: `kori_activity_log` and `kori_skill_events` in a seven-day window, completed `tasks` by `updated_at`, and a count of due `kori_corrections` |

## Local verification (done)

| Check                                                                                                  | Result                                                            |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| UI helper and MCP response agree for the same goal rows                                                | Passed (`reliability.test.ts`)                                    |
| Task percent, zero-task goals, clamping, all-done-but-active                                           | Passed (`goal-status.test.ts`)                                    |
| Deadline day in Asia/Seoul for both stored date formats                                                | Passed (`goal-status.test.ts`, `goal-health.test.ts`)             |
| A capped sitting leaves every due card due                                                             | Passed (`vocab-queue.test.ts`, `mission-engine.test.ts`)          |
| Week window is exactly seven civil days; untimed activity is not "zero practice"                       | Passed (`insights.test.ts`)                                       |
| Browser run with synthetic rows: completing a task on Home is the row goal detail reads after a reload | Passed (`daily-simplify.e2e.ts`, in-memory stand-in, no database) |

## Production verification (PENDING — owner)

These are read-only, aggregate checks. They return counts only, no titles or
content. **They were not run.** Run them only if you choose to; none of them
changes data.

```sql
-- 1. The stored health column should be untouched (expect only the default).
select health_status, count(*) from public.goals group by 1;

-- 2. Goal counts by lifecycle, to compare with the Goals page filters.
select coalesce(status, 'active') as status, count(*) from public.goals group by 1;

-- 3. Completed tasks without a usable date (these cannot be placed in a week).
select count(*) from public.tasks where completed and updated_at is null;

-- 4. How much activity carries a duration (explains "practised, time not tracked").
select (duration_ms > 0) as timed, count(*)
from public.kori_activity_log
where created_at >= now() - interval '7 days'
group by 1;

-- 5. No duplicate weekly reflection for the same week
--    (Sunday–Saturday in Asia/Seoul, as reflectionWeek in lib/insights.ts).
select (date_trunc('week', (occurred_at at time zone 'Asia/Seoul') + interval '1 day')
        - interval '1 day')::date as week_start,
       count(*)
from public.kori_journal_entries
where tags @> array['weekly-reflection']
group by 1 having count(*) > 1;
```

Column names follow the app's API layer (`lib/api/insights.ts`,
`lib/api/journal.ts`); check them against the live schema before running.
Query 5 groups by calendar week, while the app's week is the last seven days,
so a pair it reports is a prompt to look, not proof of a duplicate.

After a deploy, also compare by eye, signed in as yourself:

1. Goals page counts (Active / Completed / Archived) against query 2.
2. One goal's "N of M tasks done" against its task list.
3. The same goal through MCP `get_goal`: `taskProgress` and `deadline` should
   match the page.
4. Learn: the number of due cards in the Library is unchanged from before the
   deploy (only today's sitting is capped).

## If the owner wants the stored health column corrected

Not recommended: nothing reads it. If wanted anyway, it is an `update` on a
table shared with Orbit and needs explicit approval, a backup, a dry run that
prints the count it would change, and a scoped `where` clause. No such script
was written.
