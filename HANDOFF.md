# HANDOFF

## Snapshot

- **Updated:** 2026-12-07 (end of day).
- **`main` at `8d3018c`.** Merged today:
  - #162 iPhone 15 Pro Max check, #163 database audit doc, #164 shorter More sheet.
  - The calm UI pass in the style of rexdesk.app: #165 tokens (neutral greys, one blue accent `#0969da` / `#4c8dff`, Geist, solid bottom bar), #166 Home and Planner, #167 Learning, #168 Growth, #169 Settings, shared UI and sign-in (Finance keeps Luyra's look), #171 no animated border beam (the component is deleted).
  - #170 `lib/site-url.ts`: one place for the site's public address.
- **Branch `feat/landing-hub-calm` (this PR):**
  - A hub-first, calm landing page (`app/page.tsx`).
  - The name "Luyra" is no longer shown to users. Owner decision, 2026-12-07: the name is no longer used. Internal names stay: the nav id `apps-luyra`, server code, `apps/luyra` and `docs/LUYRA_MIGRATION.md`.
  - Finance emails now send as "H-Space", unless `RESEND_FROM_EMAIL` in Vercel overrides it. Check that value.
- **The owner's checkout** is on `main` and keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **Worktree cleanup, 2026-12-07:**
  - All finished worktrees were removed, and 34 merged local branches were deleted with `git branch -d`. Remote branches were not touched.
  - Uncommitted work from the old cleanup, work-korean, mcp-consent-fix and siteurl worktrees is backed up in `E:\Fullstack\worktree-backups\`: a `.patch` per worktree, a `.tgz` of untracked files and the base commit.
  - Unmerged local branches kept:
    - `chore/claude-ship-skill-lint-hook`
    - `docs/mcp-live-handoff`
    - `docs/second-brain-home`
    - `feat/spring-migration-inbox`
    - `integrate/luyra-finance`
    - `local/responsive-check`
- **Database:** unchanged since the read-only audit (`docs/DATABASE_AUDIT_2026-12-07.md`). Live Supabase still lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.

## Current focus

1. **Merge this PR**, then check `RESEND_FROM_EMAIL` in Vercel.
2. **Pick one Finance source of truth.** First run `select max(updated_at) from finance_transactions;` read-only on Neon `luyra`. Anything after 2026-11-14 means the stores have diverged and need a reconciliation dry run.
3. **Owner quick items:**
   - Delete the leftover folders in `E:\Fullstack\`, which are mostly `node_modules`: `h-space-calm2`, `h-space-calm5`, `h-space-calm6`, `h-space-siteurl2`, `h-space-iphone`, `h-space-simplify`, `h-space-before`, and `h-space-landing` after this PR.
   - Delete the merged remote branches.
4. **Owner decisions:**
   - Approve the database migrations one at a time. SEC-RPC-1 is recommended first and needs Orbit's OK.
   - The 14-row test-account cleanup.
   - The retired Notes, archive and Google Calendar data.
5. **Carried over:**
   - The ChatGPT-practice acceptance test.
   - AI buttons still show while API AI is off (S1).
   - MCP for ChatGPT, after containment R1 to R3.
   - H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`).
   - Auth V2 owner decisions.

## Notes for the next session

- **Calm UI conventions:**
  - Labels use `text-xs font-medium text-muted-foreground`, not uppercase tracking.
  - Surfaces use `app-surface` or `border-border bg-card`, with `shadow-sm` at most.
  - Use one accent (`primary`). Keep semantic colours only for real states: success, warning and destructive.
  - Use no glows, gradients or looping animation.
  - Global `h1`–`h6` get `text-foreground`, so a heading on a dark panel needs its own `text-white`.
- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server. Run read-only SQL only, and only with the owner's approval for that run.
- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` (Geist font fetch). Add the e2e Supabase env vars when you need mocks.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Route sweep: `UI_SWEEP=1 UI_SWEEP_ROUTES=a,b` (an empty entry, `UI_SWEEP_ROUTES=,`, means `/`), `UI_SWEEP_WIDTHS=430,1440`, `UI_SWEEP_LABEL=x`, optional `UI_SWEEP_DARK=1`.
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.
- `vault-dashboard.test.tsx` can time out under the full suite. It passes on its own.
