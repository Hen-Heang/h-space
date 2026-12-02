---
tags: [h-space, ui, ux]
date: 2026-12-02
status: on branch, not merged
---

# UI — Calm Home and Finance (2026-12-02)

Part of [[H-Space]]. Branch `ui/home-finance-calm` (local, not pushed).
Source of truth for the details lives in the repo — this note is the summary:

- Finance: `apps/web/docs/finance-redesign.md` §8
- Home and shared rules: `apps/web/docs/design-system.md` §5

## What changed

**Home** — answers "what needs my attention today?"

- Today shows up to 5 tasks; "+N more" is now a link to Tasks.
- "Progress" heading with sub-headings → peer sections: Goals | Habits today, then Korean practice.
- Goal rows: health status beside the title; task completion is a separate neutral "n of m tasks done" bar (finishing tasks ≠ reaching the outcome).
- My Apps + Continue → one **Shortcuts** list: recents first, then apps, each destination once, skipping pages Home already links to (Learning was shown twice).

**Finance Overview** — month → net cash flow → budget → needs attention → recent activity → details.

- Needs attention moved up beside the budget; it's the only place a budget warning is coloured (was shown three ways).
- Top 4 categories, rest in Analytics.
- The two "left" amounts are labelled ("Left in category budgets" vs "Left after all spending"); duplicate hidden when equal.
- Financial health collapses into a row; the daily chart left Overview (Analytics has it); Review is a row.
- 375px page height 3,490px → 2,748px.

## Why it's better

Fewer framed blocks and fewer repeated signals; the actionable thing (tasks, budget warnings) comes first; detail is one tap away instead of always on screen.

## Reused

`PageSection`, `RowList`, `CompactSummary`, `AppShortcut`, `HealthBadge`, `FinanceSection`, `FinanceProgress`, `app-surface`, native `<details>`. No new dependencies.

## Results (synthetic fixtures only)

- Vitest: 239 files / 2,587 tests pass. ESLint: 0 errors (7 pre-existing warnings elsewhere). `next build`: passes.
- Playwright `finance-overview`: 9/9 (one needed a rerun after a dev-compile timeout). UI sweep for Home and 5 Finance routes: no horizontal overflow 320–1440.
- Screenshots: `apps/web/test-results/ui-sweep/calm-before|calm-after/` (git-ignored, synthetic data).

## Still open

- Full keyboard / screen-reader pass and 200% zoom check.
- Transactions and entry sheets weren't changed in this round.
- Owner decision: keep the Daily spending chart off Overview?
