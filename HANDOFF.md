# HANDOFF

## Snapshot

- **Updated:** 2026-12-03.
- **`main` at `0cf6ee7`** (#153 calm Home and Finance Overview, merged; before it #152 touch targets, #151 e2e Supabase session — the 2026-11-30 UI plan's steps 0, 1 and 3 are merged).
- **Direction, 2026-12-03 (docs only):** public registration with one private workspace per user is approved; Supabase Auth stays the identity provider and h-space-api is the planned resource server. Nothing is built or switched on — `/register` is still the invite-only notice. Instructions updated in `AGENTS.md`, `apps/web/AGENTS.md` and `docs/SPRING_EXIT_PLAN.md`. The owner's checkout keeps unrelated uncommitted work (`apps/web/lib/api/finance-client.ts`, `docs/AI_INTEGRATION_UPGRADE_PLAN.md`, `false`, `v.title`, `luyra-web/`, `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`); leave it alone.
- **Branch `ui/home-finance-calm` (merged as #153):** quieter Home and Finance Overview, UI only — no data, API, calculation or auth change.
  - **Home:** peer sections Today (up to 5 tasks, "+N more" links to Tasks) · Goals | Habits today · Korean practice · Shortcuts. Goal health is the status beside the title; task completion is a separate neutral bar. My Apps + Continue merged into one Shortcuts list (recents, then apps, each once, none Home already links to — `mergeHomeShortcuts`, tested); home `ContinueCard` deleted.
  - **Finance Overview:** month → cash flow → budget (top 4 categories, neutral "% of budget") → Needs attention (moved up; the only coloured warning) → recent activity → Details (Financial health as a `<details>` row, Analytics, Review). Daily spending chart left Overview (Analytics has it). The two "left" figures are labelled; the guide's is hidden when equal (`dailyGuideFigures`, tested). 375px height 3,490 → 2,748px.
  - Responsive follow-up: shared `ROW_LINE`/`ROW_TITLE`/`ROW_AMOUNT` row classes stop 320px titles being cut to a word and amounts splitting mid-number (Transactions, Recent activity, Budgets, Subscriptions, Analytics); Analytics summary is one column below 360px. Sweep: Home + all 8 Finance routes × 7 widths, light, dark and touch — no overflow.
  - Docs: `apps/web/docs/finance-redesign.md` §8, `docs/design-system.md` §5, `apps/web/AGENTS.md` (/home bullet); Obsidian note `second-brain/Work & Projects/H-Space/UI - Calm Home and Finance.md`.
  - Checks: vitest 239 files / 2,587 tests, ESLint 0 errors (7 old warnings), `next build` (needs `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` here for Google Fonts), Playwright `finance-overview` 9/9 (one rerun), UI sweep Home + 5 Finance routes with no overflow. Screenshots: `apps/web/test-results/ui-sweep/calm-before|calm-after/`.

## Current focus

1. **`ui/home-finance-calm` is merged (#153); owner decisions from it remain.** Decide: keep Daily spending off Overview? Is "Shortcuts" the right name?
2. **UI plan, remaining steps** (from 2026-11-30): 2 shell (header Settings icon, 39-link More sheet), 4 Planner, 5 Learning, 6 My Apps / Settings / Vault on a shared `SettingsGroup`, 7 full re-sweep + keyboard pass. Step 3 (Finance Overview) is covered by this branch.
3. **Not done in this round:** the transaction entry sheets (unchanged), a keyboard/screen-reader and 200% zoom pass on the new Home and Overview, Home dark-mode screenshots.
4. **Owner decisions still open:** glass bottom bar; where My Apps and H-Vault live in the desktop sidebar; "Ask Hengo" label at 320px.
5. **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`) and **Auth V2 owner decisions** — unchanged; see the 2026-11-30 and 2026-11-27 history entries.

## Notes for the next session

- Synthetic UI runs: start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`; Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`, system Chrome, `--workers=1`. Stop the dev server before the full vitest run.
- Next's dev indicator covers the bottom bar's More tab in screenshots; hide `nextjs-portal` in scratch scripts.
