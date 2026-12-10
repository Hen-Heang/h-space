# Leaving h-space-api (Spring) — plan

> **Superseded for direction — 2026-12-03.** Kept as history. Current
> direction: Supabase Auth is the only identity provider, registration will be
> public with one private workspace per user, and h-space-api is the planned
> Spring Security resource server for APIs migrated one domain at a time. The
> facts below (outage, removed clients, current data owners) still hold; the
> plan to retire Spring does not. See the Obsidian notes *16 SEC-01* and
> *17 Public Registration and Multi-user Security Architecture*.

Owner decision, 2026-11-21: retire the Spring service `h-space-api` and its VPS.
H-Space runs only on **Vercel + Supabase + Neon**: no server of our own to
patch, pay for or keep awake.

> **Update 2026-11-25 (owner):** h-space-api is kept as a learning sandbox on
> Railway instead of being archived. It has its own database and no
> `SUPABASE_*` secrets, and nothing in H-Space calls it; everything below
> about H-Space's own architecture still holds.

## Why

- **Outage, 2026-11-19.** The Neon project `h-space-api` (free plan) used up
  its monthly compute (~110 of 100 CU-hours) and Neon suspended it until
  2026-12-01. Spring's Hikari pools kept the database awake 24/7: each prod
  module's `application-prod.yml` kept one idle connection (`minimum-idle: 1`)
  and HikariCP pings an idle connection every 2 minutes, so Neon's 5-minute
  suspend never triggered (Neon's operation log shows no suspend from
  2026-11-09 18:41 to the 11-19 cut-off). Fixed in h-space-api #39
  (`minimum-idle: 0`, 60 s idle timeout). An earlier version of this line
  blamed `api-core`'s pool settings; each module's own file overrides those.
  With no database, sign-in, refresh, H-Vault, the Spring inbox and
  `/finance` (same Neon project) all failed. The project is back on Neon's
  paid Launch plan since 2026-11-25.
- **Security.** The token bridge (`POST /api/auth/supabase-token`) means the
  VPS holds the Supabase JWT secret and the service-role key. Anyone who
  breaks into the VPS can forge a session for any user of the Supabase project,
  Orbit's included. Supabase Auth is vendor-maintained and tested; our
  Spring auth had not been audited yet.
- **Cost and operations.** No VPS, no Caddy, no JWT secret of our own to rotate.

## Target

| Area                            | Before                                                      | After                                                         |
| ------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------- |
| Sign-in, sessions, TOTP MFA     | h-space-api (`users`, `refresh_tokens`, … in Neon `hspace`) | **Supabase Auth** (same user UUIDs)                           |
| Supabase data access            | bridge-issued token                                         | the Supabase session's own token                              |
| App data (Planner, Learning, …) | Supabase + RLS                                              | unchanged                                                     |
| Inbox                           | hub-api (`NEXT_PUBLIC_DATA_SOURCE_INBOX=spring`)            | Supabase `kori_inbox_items` (flag unset)                      |
| H-Vault ciphertext              | hub-api → Neon `hspace`                                     | **Neon `hspace`, unchanged**, through a Vercel route (step 3) |
| Finance                         | Vercel route → Neon `luyra`                                 | unchanged                                                     |

User ids don't change: accounts were first imported from Supabase into Spring
with the same UUIDs (h-space-api `docs/supabase-user-import.md`) and the bridge
kept an `auth.users` row for each one. Every RLS row stays linked.

## Steps

**Status, 2026-11-21:** step 1 (#126), step 3 (#128) and the code part of
step 4 (#130) are merged and deployed, along with the second authenticator
(#127); step 2's code change came with #130. Open: step 0 (stop the VPS
container), step 2's inbox data copy and step 3's Neon setup (both after
2026-12-01), and step 4's owner part (VPS, archive, JWT-secret decision).
The MFA database rule is in `main` but **not applied**.

0. **Contain the outage (owner).** Stop the Spring container on the VPS before
   2026-12-01 so it can't use up December's Neon compute. Without Spring nothing
   holds a connection, so Neon should scale to zero between requests.
1. **Sign-in on Supabase Auth** (`feature/supabase-auth`). Email + password,
   email code, Google ID token and TOTP MFA via supabase-js. The bridge, the
   Spring auth client, username login, invites, account-unlock and
   verify-email token pages are retired. Needs Supabase dashboard settings
   (below). Restores Home, Planner, Learning and the other Supabase pages
   without Neon.
2. **Inbox back to Supabase.** Done in code by step 4 (#130): the Spring store and
   `NEXT_PUBLIC_DATA_SOURCE_INBOX` are gone, so the inbox always reads
   `kori_inbox_items` (deleting the variable from Vercel is just tidying).
   Still open: after Neon is back, copy any `inbox_items` created in Spring
   into `kori_inbox_items`. Needs approval: a write to the live database.
3. **H-Vault through a Vercel route** — built on `feature/vault-route-neon`
   (see "Step 3 status" below). `app/api/vault/*` reads and writes the
   existing `vault_keysets` / `vault_items` in Neon `hspace` with the Neon HTTP
   driver (like finance). The route verifies the Supabase session, **requires
   `aal2`** and scopes every query by the verified user id. The browser-side
   encryption doesn't change; only the transport does. No ciphertext is moved.
   The pending independent security review must cover this route.
4. **Cleanup.** Code part merged (#130): removed
   `lib/api/auth-http.ts`, `hspace-http.ts`, `lib/server/hspace-inbox.ts`,
   the Spring inbox store and `isSpringInboxEnabled`, the inbox-reminder
   guard, and the h-space-api origins in `lib/csp.ts` (`connect-src` no
   longer lists `api.henheang.site` or `localhost:8080`). Owner part, still
   open: delete `NEXT_PUBLIC_AUTH_API_URL`, `NEXT_PUBLIC_HSPACE_API_URL`
   and `NEXT_PUBLIC_DATA_SOURCE_INBOX` from Vercel; shut down the VPS (after
   the inbox copy, which needs Spring's data in Neon, not the VPS); archive
   h-space-api as a learning repo; decide on rotating the legacy JWT secret.

## Step 3 status (2026-11-21)

**Merged and deployed 2026-11-21 (#128), not enabled against Neon yet**
(Neon is suspended until 2026-12-01). The real SQL was exercised end to end
in Chrome against a throwaway Postgres with hub-api's schema behind Neon's
local HTTP proxy (`tests/e2e/signed-in-journey.e2e.ts`, all 6 passed), but
not yet against Neon itself. In production the vault answers 503 until
`VAULT_DATABASE_URL` is set.

- Routes `app/api/vault/{keyset,reset,items,items/[id]}`; gate, schemas and
  SQL in `lib/server/vault/*`; browser transport `lib/api/vault-http.ts`.
  Same contract as hub-api (versions, 409s, 1,000-item cap, ids unique across
  users, reset deletes both, audit rows), minus the optional step-up code
  the web app never sent.
- **Before turning it on (owner, after Neon is back):**
  1. A least-privilege Neon role for the route. Creating it is a live-database
     change and needs approval. Generate the password in the Neon console,
     never in a file:
     ```sql
     create role vault_app login;  -- set the password in the Neon console
     grant connect on database hspace to vault_app;
     grant usage on schema public to vault_app;
     grant select, insert, update, delete on vault_keysets, vault_items to vault_app;
     grant insert on audit_logs to vault_app;
     -- the hourly reset/keyset limit counts the caller's own rows:
     grant select (user_id, event_type, created_at) on audit_logs to vault_app;
     ```
  2. Set `VAULT_DATABASE_URL` (that role's pooled connection string) in Vercel
     Production and Preview: server-only, never `NEXT_PUBLIC_`.
  3. Run the SQL for real against a **Neon branch** of `hspace` (copy-on-write,
     isolated): create a keyset, add/update/delete an item, a stale-version
     409, reset. Then try it on the preview: unlock, list, and confirm the
     items decrypt. That proves the Supabase user id equals the id the
     envelopes are bound to.
- **Step-up and rate limit (2026-11-25):** reset and keyset replacement now
  need an authenticator code from the last 5 minutes (the token's `amr`) and
  are capped at 5 per user per hour (`apps/web/docs/h-vault.md`, Security
  controls). The cap needs the column-level `audit_logs` grant above; without
  it those two routes fail with a permission error, every other vault route
  is unaffected. (hub-api limited these two routes to 5 a minute per client,
  in memory; its step-up was off by default.)
- **Known gaps:** vault rows reference the Spring-era `users` table (a new
  Supabase-only account gets a clear 409).

## Supabase settings for step 1 (owner, dashboard)

The project is shared with Orbit, so these are project-wide.

- **Auth → Providers → Email:** enabled. **Google:** enabled with the same
  client ID as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- **Auth → Multi-factor:** TOTP enrollment and verification enabled (the default).
- **Auth → Email templates → Magic link:** include `{{ .Token }}` so the email
  carries the 6-digit code the "Email code" sign-in asks for (keeping the
  link is fine for Orbit).
- **Auth → URL configuration → Redirect URLs:** include
  `https://hengo.henheang.site/reset-password` (and the preview/local
  equivalents) for password-reset links.
- **New accounts:** H-Space no longer offers self sign-up; the email code
  never creates an account (`shouldCreateUser: false`). Add a person under
  Auth → Users → Add user; they sign in with an email code. Whether the
  project itself allows sign-ups is an Orbit-wide setting; H-Space data is
  protected by RLS either way.

## Known gaps after step 1 — decide before relying on MFA

- **MFA must be enrolled again.** TOTP secrets can't move from Spring to
  Supabase. Supabase has no backup codes, so the backup is a **second
  authenticator** (`feature/backup-authenticator`): link two devices, pick
  either at sign-in, remove a lost one with the other. With only one device,
  a lost phone still needs a project admin to remove the factor.
- **MFA in the database: written, not applied.**
  `apps/web/supabase/migrations/20261121120000_require_mfa_when_enrolled.sql`
  adds a restrictive policy to every RLS table in `public`, Orbit's shared
  tables included (owner decision, 2026-11-21). It requires `aal2` only when
  the user has a verified factor. Tested on a throwaway local Postgres
  (`apps/web/supabase/tests/require_mfa_when_enrolled.test.sh`, all 16
  checks passed). Apply it after this PR merges and the owner has enrolled
  MFA in Supabase. It's a live-database change and needs the owner's go-ahead.
  After applying, check the MCP connector with MFA on (its tokens may be
  `aal1`). Not covered: `storage.objects` and Orbit's older
  security-definer functions.
- **Legacy JWT secret.** Retiring the bridge stops the VPS from minting tokens,
  but whoever has the secret still could. Rotating to Supabase's asymmetric
  signing keys closes that; it affects Orbit too, so it's a separate decision.
- **Passwords changed in Spring** after the import aren't in Supabase. Use
  "Forgot password" or the email code once.

## Rollback

Step 1 is a frontend-only change. Reverting the PR restores the Spring client,
which works again once Neon's compute is back and Spring is running.
