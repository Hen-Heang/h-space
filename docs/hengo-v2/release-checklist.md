# Hengo V2 release checklist (2026-12-26)

Branch `refactor/hengo-v2-simplification`. **Nothing is committed, pushed,
merged or deployed.** Every step below is the owner's.

## Before merging

- [ ] Read the diff. Suggested commit split is in `implementation-summary.md`.
- [ ] `pnpm lint`, `pnpm test`, `pnpm build` from the repo root (results from
      this session are in `regression-test-report.md`).
- [ ] Decide the three open questions in `feature-decisions.md`.
- [ ] Open a pull request; do not commit on `main`.

## Database

- [ ] Nothing to apply. This release has **no migration** and needs no SQL.
- [ ] Do not run a repair on `goals.health_status`; it is no longer read.

## Environment

- [ ] No new environment variable. No existing one changes meaning.
- [ ] `NEXT_PUBLIC_FEATURE_NOTES` stays as it is (off). Turning it on brings
      the six project-note MCP tools back and removes their disabled stubs.

## Preview deployment (before production)

Signed in as yourself on the preview URL:

- [ ] Phone (or 390 px): the bottom bar is Home · Goals · Learn · Insights;
      the avatar opens the menu with Finance, Memory, My Apps, Settings.
- [ ] Desktop: the sidebar has the same four plus Settings; the account menu
      lists Finance, Memory and My Apps.
- [ ] Home shows one focus goal, at most three tasks for today, today's
      practice as "10 words · …", and This week.
- [ ] Goals: Active / Completed / Archived counts look right; search finds a
      goal by title; one goal's "N of M tasks done" matches its task list.
- [ ] Learn: the Library's due count is unchanged; today's sitting offers 10.
- [ ] Insights: this week's numbers load; the previous week opens with the
      arrow; a reflection saves and is still there after a reload (it also
      appears in Reflect as a journal entry).
- [ ] Old addresses still open: `/goals/tasks`, `/goals/calendar`, `/inbox`,
      `/growth/habits`, `/growth/journal`, `/progress`, `/finance`, `/vault`,
      `/settings`.
- [ ] Signed out, `/insights` redirects to `/login?next=/insights`.

## MCP (after the production deploy)

- [ ] Reconnect the MCP client so it fetches a fresh tool list (version 0.3.0).
- [ ] `get_hengo_server_info` reports 0.3.0.
- [ ] `list_goals`: `healthStatus` is no longer `not_started` for a goal with
      finished tasks; `taskProgress` matches the Goals page.
- [ ] `get_weekly_progress`: `from`/`to` span seven days; `timeTracking`
      explains a zero.
- [ ] `list_knowledge_projects` is not in the tool list.

## Data checks

- [ ] Optional read-only queries in `data-integrity-report.md`.

## Rollback

The release changes code only, so rollback is a redeploy:

1. Vercel: promote the previous production deployment (or revert the merge
   commit and redeploy).
2. No database step: nothing was migrated, and the rows written by the new
   code are valid for the old code (`tasks.updated_at` is an ordinary
   timestamp; a weekly reflection is an ordinary journal entry).
3. A browser that already stored a daily review cap keeps its own choice in
   either version.
4. MCP clients should reconnect after a rollback too, since the tool list and
   version change back.

## Not production-safe claims

Do not describe any of these as verified until done:

- Production data was not checked.
- Real-device behaviour (iPhone Safari toolbar, soft keyboard over the
  reflection fields, safe areas) was only emulated in Chrome.
- MCP authorization was not tested with two real accounts.
