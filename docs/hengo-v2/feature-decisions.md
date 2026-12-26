# Hengo V2 feature decisions (2026-12-26)

What was kept, merged and hidden, and where each hidden feature can still be
reached. **Nothing was deleted**: every route, component, table, API and MCP
tool that existed before this work still exists. "Hidden" means "not in the
primary navigation".

The one place that decides visibility is `apps/web/lib/navigation.ts` (the
layers `workspaceNavItems`, `mobileNavItems`, `secondaryNavItems`,
`workspaceTabs`). There is no feature-flag framework.

## Primary navigation

| Before (desktop / phone)                                    | After (both)                    |
| ----------------------------------------------------------- | ------------------------------- |
| Overview · Planner · Finance · Learning · Settings / + More | Home · Goals · Learn · Insights |

Settings is in the desktop sidebar under a divider and in the account menu.
On phones the header's avatar opens the menu (there is no More tab).

## Kept and improved

| Feature                     | What changed                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| Home                        | Four sections: Current focus, Today, Learning, This week                                      |
| Goals, milestones, tasks    | Active · Completed · Archived filter, search, one status source shared with MCP               |
| Korean vocab and flashcards | A daily sitting of 10 words; the full backlog stays in the Library; the schedule is untouched |
| Corrections                 | Up to 3 in the daily sitting                                                                  |
| Learning history            | Unchanged (Learn › Today's Library list, and Insights › Progress)                             |
| Weekly review               | Three questions on Insights, saved through the existing journal                               |
| MCP integration             | Derived goal status, exact week windows, withdrawn-tool stubs, version 0.3.0                  |

## Merged

| Old place                          | Now                                                                           | Old address                    |
| ---------------------------------- | ----------------------------------------------------------------------------- | ------------------------------ |
| Planner (Tasks · Goals · Inbox)    | Goals workspace: **Goals · Tasks** tabs                                       | all still work                 |
| Calendar                           | "Upcoming tasks" button on Tasks (as before)                                  | `/goals/calendar`              |
| Inbox                              | "Inbox" button on Tasks; the Tasks tab stays lit there                        | `/inbox`                       |
| Growth (Habits · Reflect · …)      | Insights workspace: **This week · Progress · Reflect · Habits · Recovery**    | `/growth/*`                    |
| Review (morning, evening, weekly)  | Reflect's templates (already the case), plus the weekly questions on Insights | `/review/*` redirect as before |
| Habits                             | A tab under Insights                                                          | `/growth/habits`               |
| Statistics, achievements, timeline | Insights › Progress (already the case)                                        | redirect as before             |
| Daily planner                      | Home › Today (three actions) and Goals › Tasks                                | `/goals/tasks`                 |
| Learning pages                     | Learn (Today · Library · Speak, unchanged)                                    | redirect as before             |

## Hidden from the primary navigation

| Feature                    | Why                                                | How to reach it                                                      |
| -------------------------- | -------------------------------------------------- | -------------------------------------------------------------------- |
| Finance                    | Not part of the growth dashboard                   | Account menu (desktop), header menu (phone), Search, `/finance`      |
| Memory (Memories)          | Secondary                                          | Account menu, header menu, Search, `/ask-hengo/memories`             |
| My Apps and H-Vault        | Secondary                                          | Account menu, header menu, Search, `/apps`, `/vault`                 |
| Assistant (Ask Hengo/chat) | Built-in AI chat is off (`AI_FEATURES_ENABLED`)    | Listed in the menus only while AI is on; `/chat` still resolves      |
| Full calendar              | A task view, not a destination                     | Tasks › "Upcoming tasks", `/goals/calendar`                          |
| Inbox                      | A task view, not a destination                     | Tasks › "Inbox", `/inbox`                                            |
| `/goals/overview`          | Duplicated Home and Goals                          | Direct address, Search                                               |
| Notes                      | Already retired behind `NEXT_PUBLIC_FEATURE_NOTES` | Unchanged: turn the flag on                                          |
| Home's old Goals list      | Replaced by Current focus                          | `components/home/ActiveGoalsCard.tsx` is kept but no longer rendered |

## Left unchanged on purpose

- H-Vault, Finance, Recovery, Reminders, Settings, sign-in and two-step
  verification: no code in those areas was touched.
- All Supabase tables, columns, RLS policies and RPCs. No migration was written.
- Navigation ids (`today`, `learn`, `plan`, `grow`, `memory`, `apps`, `ai`) and
  item ids: last-visited tracking stores them.
- `apps/luyra` and every deployment setting.
- MCP tool names, inputs and existing output fields. New output fields are
  optional additions.

## Decisions that are the owner's to make

1. **Remove `ActiveGoalsCard.tsx`?** It is unused after this change. Kept so a
   rollback of Home is a one-file edit.
2. **A `completed_at` column on `tasks`.** Completions are dated by
   `updated_at` today (see `goal-progress-rules.md`). An exact completion date
   needs an additive migration on the database shared with Orbit, so it is a
   proposal only.
3. **Monthly review.** Not built: the weekly numbers are reliable only from
   the date task writes began stamping `updated_at` everywhere.
