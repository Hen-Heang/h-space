# HANDOFF

## Snapshot

- **Updated:** 2026-11-30.
- **`main` at `c26294a`** (#150, Auth V2 results docs). The owner's checkout keeps unrelated uncommitted work (`apps/web/lib/api/finance-client.ts`, `docs/AI_INTEGRATION_UPGRADE_PLAN.md`, `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`); leave it alone.
- **UI/UX redesign audit (2026-11-30), source + rendered.** 17 signed-in routes × 7 widths (320–1440), light and dark, plus More sheet, Finance quick add, task composer, Vault add dialog and Settings keyboard order; synthetic data only. No horizontal overflow anywhere. Findings and the ordered plan were delivered in the session (not yet written into `apps/web/docs/ui-redesign-audit.md`); the open PRs are steps 0 and 1:
  - **PR `test/e2e-supabase-session` (step 0):** eleven e2e specs still seeded the pre-2026-11-21 `hspace-auth` session, so every signed-in spec (and the UI sweep) was measuring `/login`. New `tests/e2e/synthetic-session.ts` seeds a Supabase-format session (`koriai-auth`); the sweep also answers every `/api/**` call itself. Local: 70/72 pass in the ten specs (1 skip by design, 1 dev-compile timeout that passes on rerun); sweep renders signed in again.
  - **PR `fix/ui-touch-targets-and-labels` (step 1):** 44px touch targets for Vault's view switch, layout toggle and row website link, phrase-card actions and filter chips, Finance's "needs attention" link (via an `after:` hit area), and **every `DropdownMenuItem`** (the shared item was ~28px on touch); the phrasebook filter badge 11px → 13px; Settings' Display name input gets a real label (new `settings/page.test.tsx`, fails on the old code). Vault: classes only. Local: vitest 239 files / 2,580 tests, `tsc`, ESLint, `next build` clean; measured 44–45px at 375px with touch emulated.

## Current focus

1. **UI plan, next steps after the two PRs** (each its own PR, owner approves each): 2 shell (drop the header Settings icon — the title is cut to "O." at 320px; trim the 39-link More sheet and its two "Overview" items), 3 Finance Overview (3,490px at 375; reorder Needs attention, fewer rows on phones, label the two "left" figures — no calculation change), 4 Planner (goal-detail double back/title, Tasks layers + retry), 5 Learning (`/learn` duplicate tiles, `/practice` double gutter, `/practice/today` tabs and blue), 6 My Apps / Settings / Vault on a shared `SettingsGroup` (Vault layout only), 7 full re-sweep + keyboard pass.
2. **Owner decisions for the UI plan:** keep or flatten the glass bottom bar; where My Apps and H-Vault live in the desktop sidebar (today only via Home, Settings' "Workspace › My Apps" row and the Quick Switcher — keep that row until decided); whether "Ask Hengo" stays labelled at 320px.
3. **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`): `VAULT_DATABASE_URL` isn't set in Vercel and the `vault_app` role doesn't exist yet in Neon `h-space-api` / `hspace`. Next: the Neon-branch test of the role SQL in `docs/SPRING_EXIT_PLAN.md`, then production. (Unchanged since 2026-11-27.)
4. **Auth V2 owner decisions** H6, H12, H13, H14, H15 and the live read-only audit — see the 2026-11-27 history entry.

## Notes for the next session

- Synthetic UI runs: start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false` (demo vault, nothing can reach the live database) plus `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`; Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`, system Chrome, `--workers=1`. Stop the dev server before the full vitest run, or ~40 tests time out.
- Next's dev indicator covers the bottom bar's More tab in screenshots and blocks clicks on it; hide `nextjs-portal` in scratch scripts.
- Audit screenshots (git-ignored) are in the owner's checkout under `apps/web/test-results/audit-1130/`.
- Agent worktrees from this session: `E:\Fullstack\h-space-ui-audit` (step 0) and `E:\Fullstack\h-space-ui-pr1` (step 1). Remove them with the owner's OK once the PRs merge.
