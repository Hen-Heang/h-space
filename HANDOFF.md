# HANDOFF

## Snapshot

- **Updated:** 2026-12-07.
- **`main` at `c00ddd1`:** #161 (daily navigation, Home and Planner simplification), #160 (H6 migration fix, **not applied live**), #159 (register buttons on phones).
- **The owner's checkout** is on `main` and keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **PR #162, open:** test-only. Adds an iPhone 15 Pro Max (430x932) viewport and a "last item clears the bottom bar" check to `daily-simplify.e2e.ts`. The 430px route sweep with touch passed 89/89.
- **Database audit (read-only), 2026-12-07:** `docs/DATABASE_AUDIT_2026-12-07.md`.
  - **Finance has two writable stores.** H-Space `/finance` reads Neon `luyra`. Luyra moved to Supabase `money-flow`, schema `luyra`, on 2026-11-25 (luyra-web #44). Neon was not reachable, so whether they have diverged is unknown.
  - **Live Supabase lacks the MFA, `kori_app_access` and SEC-RPC-1 migrations.** The catalog confirms none of them is applied.
  - **Only cleanup candidate:** 14 leftover rows of the documented end-to-end test account. Not approved yet.

## Current focus

1. **Pick one Finance source of truth.** First run `select max(updated_at) from finance_transactions;` read-only on Neon `luyra`. Anything after 2026-11-14 means the two stores have diverged and need a reconciliation dry run.
2. **Owner quick items:**
   - Merge #162.
   - Delete the merged remote branches (#158 to #161). The git guard blocks pushes from a `main` checkout.
   - Remove the leftover folders `E:\Fullstack\h-space-iphone`, `h-space-simplify` and `h-space-before`.
3. **Owner decisions:**
   - The 14-row test-account cleanup.
   - Archive or keep retired Notes data, the `archive` schema, the Google Calendar table and the old Money Flow `public` Finance tables.
   - A staging run for the unapplied MFA, admission and SEC-RPC-1 migrations.
4. **Carried over:**
   - The ChatGPT-practice acceptance test.
   - AI buttons still show while API AI is off (S1).
   - MCP for ChatGPT, after containment R1 to R3.
   - H-Vault answers 503 in production (`VAULT_NOT_CONFIGURED`).
   - Auth V2 owner decisions.

## Notes for the next session

- **There's no Neon connection in Claude sessions.** Supabase is reachable through the MCP server. Run read-only SQL only, and only with the owner's approval for that run.
- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
  - Run Playwright with `PLAYWRIGHT_BASE_URL`, system Chrome (`PLAYWRIGHT_EXECUTABLE_PATH`) and `--workers=1`.
  - Opt-in specs:
    - `DAILY_SIMPLIFY=1` (`daily-simplify.e2e.ts`, stateful PostgREST mock)
    - `UI_SWEEP=1 UI_SWEEP_TOUCH=1 UI_SWEEP_WIDTHS=430` (iPhone 15 Pro Max)
- **Stopping a background `next dev`:** a task stop can leave the node server running. It holds the port and locks the worktree folder. Kill it by port.
