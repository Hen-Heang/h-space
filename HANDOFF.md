# HANDOFF

## Snapshot

- **Updated:** 2026-12-03.
- **`main` at `87156a2`**: #156 (SEC-01A, API AI and Notion capture off by default), #155 (SEC-RPC-1 containment migration, merged, **not applied live**), #154 (public multi-user direction), #153 (calm Home and Finance).
- **The owner's checkout** keeps unrelated uncommitted work. Leave it alone:
  - `apps/web/lib/api/finance-client.ts`
  - `docs/AI_INTEGRATION_UPGRADE_PLAN.md`
  - `false`, `v.title`, `luyra-web/`
  - `second-brain/.claudian/`, `second-brain/.obsidian/workspace.json`
- **Owner decision MIN-08 (2026-12-03):** H-Space works without paid AI calls.
  - Korean coaching happens in ChatGPT on each user's own account; vocabulary capture, flashcards, Planner and Finance stay in H-Space.
  - In-app use of a ChatGPT subscription is a future option only, and needs verified eligibility under OpenAI's official program.
  - Recorded in the owner's Obsidian vault (`E:\second-brain`, PR [second-brain#10](https://github.com/Hen-Heang/second-brain/pull/10), open):
    - *HS11 Learning*: paid-AI vs independent actions, the first PR spec, the starter prompt and the acceptance test.
    - *15 AI Integration Upgrade Audit*: route behaviour and the later MCP step.
    - *14 Playbook §11.1*: MIN-08 row.
- **Branch `feat/korean-chatgpt-practice` → PR [#157](https://github.com/Hen-Heang/h-space/pull/157), open, not merged.** Adds "Practice in ChatGPT" to Korean Coach. Frontend only: no API, flag, schema or CSP change.
  - **The card:** an editable workplace-Korean starter prompt (natural correction, English meaning, Khmer line), with Copy prompt, Open ChatGPT (new tab) and Reset prompt.
  - **Where:** mounted outside the dashboard's loading/error branches on `/korean-coach`, so it shows even when Coach data doesn't load.
  - **Vocabulary is unchanged:** new words are still saved through Vocabulary → Add word. There is no Khmer field on `kori_vocab_cards`.
  - **Files:** `apps/web/lib/korean-coach/chatgpt-prompt.ts` (+ test), `apps/web/components/korean-coach/ChatGptPracticeCard.tsx` (+ test), `apps/web/app/(main)/korean-coach/page.tsx`.
  - **Checks:**
    - vitest 245 files / 2,666 tests
    - ESLint 0 errors (7 old warnings)
    - `next build` passes
    - UI sweep of `/korean-coach` and `/vocab` at 320/375/768/1440, no overflow. Screenshots in `apps/web/test-results/ui-sweep/chatgpt-practice/`.
  - **Not run:** dark mode, touch emulation, keyboard/screen-reader pass, and the acceptance test on a Vercel preview.

## Current focus

1. **Review and merge #157 and second-brain#10.** Then run the acceptance test on a preview with `AI_FEATURES_ENABLED` unset: copy the prompt → practise in ChatGPT → add a word → review it as a flashcard, on desktop and mobile.
2. **Gaps with API AI off:**
   - **Audio:** all pronunciation and listening audio is OpenAI text-to-speech only (`components/ui/SpeakButton.tsx`, `/api/ai/tts`) and now fails silently. A browser `speechSynthesis` fallback is the next learning-side PR. `CoachAudioPlayer` already does this in mock mode.
   - **AI buttons still show** (#156 is server-only): Ask Hengo, Coach practice, deck builder, hints, daily phrase. Hiding them is scope cleanup S1.
3. **MCP for ChatGPT is later.** It comes only after the MCP containment (R1–R3) and only if the target ChatGPT account supports custom connectors. Read-only first, with an Alice/Bob isolation test in staging.
4. **Carried over:**
   - **#153 owner decisions:** Daily spending off Overview? "Shortcuts" name?
   - **UI plan steps:** 2 (shell), 4 (Planner), 5 (Learning), 6 (`SettingsGroup`), 7 (re-sweep and keyboard pass).
   - **Other owner decisions:** glass bottom bar; where My Apps and H-Vault go in the sidebar; "Ask Hengo" label at 320px.
   - **H-Vault answers 503 in production** (`VAULT_NOT_CONFIGURED`).
   - **Auth V2 owner decisions.**
   - **SEC-RPC-1 live apply:** owner decision, after an Orbit caller check.

## Notes for the next session

- **Synthetic UI runs:**
  - Start `next dev` with `NEXT_PUBLIC_SUPABASE_URL=https://e2e-supabase.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key NEXT_PUBLIC_FEATURE_VAULT_LIVE=false NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`.
  - Run Playwright with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`, system Chrome and `--workers=1`. `/korean-coach` is already in the sweep's route list.
  - Stop the dev server before the full vitest run.
- Next's dev indicator covers the bottom bar's More tab in screenshots; hide `nextjs-portal` in scratch scripts.
- The owner's Obsidian vault is `E:\second-brain`, its own Git repo, with PRs to `Hen-Heang/second-brain`. The in-repo `second-brain/` folder is a different, small vault.
