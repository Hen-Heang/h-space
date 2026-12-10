# Database audit, 2026-12-07 (read-only)

Done after the navigation simplification (#161) to find out what is safe to clean
up. Nothing was written to any database. Supabase was read via catalog queries and
aggregate counts only. **Neon could not be reached from this session**, so every
Neon statement below comes from repository docs and is unverified live.

## Which database is which

| Target                                         | Role                                                                                                                                            | Checked live |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Supabase `dnzqgnejwyucenghugrb`                | H-Space production, shared with Orbit                                                                                                           | yes          |
| Supabase `lqjjabfmaweztxkvfrsq` (`money-flow`) | **Luyra app production** (`luyra` schema, since luyra-web #44, 2026-11-25); original Money Flow data (`public`); portfolio site (`portfolio_*`) | yes          |
| Neon `h-space-api` / `luyra`                   | H-Space `/finance` (`FINANCE_DATABASE_URL`)                                                                                                     | no           |
| Neon `h-space-api` / `hspace`                  | H-Vault (live), legacy Spring accounts                                                                                                          | no           |
| Neon `divine-darkness…` / `neondb`             | old Luyra archive                                                                                                                               | no           |
| Neon Railway sandbox / `jwt_auth`              | h-space-api learning sandbox                                                                                                                    | no           |

There is no staging or preview Supabase project.

## Main finding: Finance has two stores

Luyra moved its data from Neon to `money-flow.luyra` on 2026-11-25 because the Neon
free plan ran out of compute. H-Space `/finance` still reads Neon `luyra`. Both are
copies of the same records and both are writable, so they can drift apart.
`money-flow.luyra` has no Finance writes after 2026-11-14 (latest transaction
update). Whether Neon `luyra` has later rows is unknown.

**Decide one source of truth before any Finance cleanup or migration.** Check Neon
read-only first: `select max(updated_at) from finance_transactions;`.

## Migrations: merged is not applied

Live Supabase migration history ends at `20261109…`. The live catalog confirms these
merged migrations are **not applied**:

- `20261121120000_require_mfa_when_enrolled` (no policy checks the MFA level)
- `20261127120000_kori_app_access` (table does not exist; #160 edits both)
- `20261203120000_contain_cross_user_rpcs` (SEC-RPC-1, documented not applied)

The repo's migrations folder has no baseline: core tables (`goals`, `tasks`,
`kori_vocab_cards`, …) are only described by the live catalog.

## Classification

| Object                                                   | Action            | Why                                                                                                         |
| -------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Planner + Orbit tables, Orbit cron jobs                  | KEEP              | shared with Orbit                                                                                           |
| `kori_inbox_items`                                       | KEEP              | live Inbox path; empty is not unused                                                                        |
| Vocabulary, phrasebook, skills                           | KEEP              | daily flashcards                                                                                            |
| Habits, journal, memory, chat, recovery (`kori_focus_*`) | KEEP              | still routed; #161 changed discoverability only. Habits tables have no cascade and block Auth user deletion |
| `kori_ai_usage`, `kori_mcp_audit`, reminder tables       | KEEP              | limits, audit, cron                                                                                         |
| `kori_notes`, `kori_note_projects`                       | ARCHIVE CANDIDATE | Notes retired by flag; owner decision                                                                       |
| `archive.*` schema                                       | ARCHIVE CANDIDATE | retired 2026-07-12, no code consumer, holds real user data                                                  |
| `kori_google_calendar_integrations`                      | ARCHIVE CANDIDATE | integration removed 2026-11-04, empty                                                                       |
| `money-flow.luyra`                                       | KEEP              | Luyra production                                                                                            |
| `money-flow.public` finance tables                       | UNKNOWN           | still read by an unknown consumer; one transaction not in the `luyra` copy                                  |
| `money-flow.luyra.learning_*`, `luyra.tasks`             | UNKNOWN           | stale copies of H-Space data                                                                                |
| `money-flow.portfolio_*`                                 | KEEP              | portfolio site reads them                                                                                   |
| Neon `luyra`, `hspace`                                   | KEEP              | `/finance`, H-Vault; legacy-password-less owners are not disposable                                         |
| Neon `neondb` archive                                    | ARCHIVE CANDIDATE | after the Finance store is settled                                                                          |
| Neon sandbox `jwt_auth`                                  | UNKNOWN           | not production                                                                                              |

## Only cleanup candidate

The documented end-to-end test account (kept by the owner) has 14 leftover rows in
H-Space Supabase, all created on its creation day (2026-11-21) with no dependents:
`kori_ai_usage` 12, `kori_daily_missions` 1, `kori_daily_mission_items` 1. The
account and its profiles stay. Needs explicit owner approval; stop if the counts
differ.
