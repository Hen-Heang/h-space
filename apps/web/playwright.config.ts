import { defineConfig } from "@playwright/test"

const externalBaseUrl = process.env.PLAYWRIGHT_BASE_URL
const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH

// The local stand-in for Supabase Auth (tests/e2e/stub-supabase-auth.mjs).
const STUB_AUTH_PORT = 54399
const STUB_AUTH_ORIGIN = `http://127.0.0.1:${STUB_AUTH_PORT}`

// Server-only settings the e2e dev server must never have (see webServer).
const BLANKED_SERVER_SECRETS = Object.fromEntries(
  [
    "FINANCE_DATABASE_URL",
    "FINANCE_ACCOUNT_LINKS",
    "VAULT_DATABASE_URL",
    "OPENAI_API_KEY",
    "AI_FEATURES_ENABLED",
    "NOTION_CAPTURE_ENABLED",
    "SUPABASE_SERVICE_ROLE_KEY",
  ].map((name) => [name, ""]),
)

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }]] : "line",
  outputDir: "test-results/playwright",
  use: {
    baseURL: externalBaseUrl ?? "http://127.0.0.1:3100",
    viewport: { width: 428, height: 926 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    colorScheme: "light",
    launchOptions: executablePath ? { executablePath } : undefined,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "iphone-12-pro-max-chromium",
      use: { browserName: "chromium" },
    },
  ],
  // The specs fake every Supabase call with page.route("**/rest/v1/**"). That
  // only works if the app's CSP (lib/csp.ts, built from
  // NEXT_PUBLIC_SUPABASE_URL) lets the browser send the request at all: with
  // no Supabase URL the client falls back to an origin the CSP blocks, the
  // request never reaches the route handler, and pages sit on their loading
  // skeletons. So the server started here always gets a synthetic Supabase
  // origin that the mocks answer — and an e2e run can't reach the real,
  // Orbit-shared database. Export real values only for the signed-in journey
  // (HENGO_E2E_STORAGE_STATE). With PLAYWRIGHT_BASE_URL, start the server
  // yourself with the same two variables.
  //
  // That origin is a local stand-in (tests/e2e/stub-supabase-auth.mjs), not an
  // unreachable host: the server-side guard in proxy.ts checks the session
  // cookie with Supabase Auth from the Next.js server, where no browser mock
  // applies, so with an unreachable origin every signed-in spec was sent to
  // /login. The stand-in accepts only the specs' synthetic token.
  webServer: externalBaseUrl
    ? undefined
    : [
        {
          command: `node tests/e2e/stub-supabase-auth.mjs ${STUB_AUTH_PORT}`,
          url: `${STUB_AUTH_ORIGIN}/health`,
          reuseExistingServer: true,
          timeout: 30_000,
        },
        {
          // `pnpm dev -- --port` would hand Next a literal "--"; call next directly.
          // Loopback only: this server trusts the stand-in above, so it must
          // not be reachable from the network (`next dev` listens on every
          // interface by default).
          command: "pnpm exec next dev --hostname 127.0.0.1 --port 3100",
          url: "http://127.0.0.1:3100",
          reuseExistingServer: true,
          timeout: 120_000,
          env: {
            NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? STUB_AUTH_ORIGIN,
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
              process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "e2e-publishable-key",
            // A developer's .env.local may hold real server secrets, and
            // `next dev` loads it. An empty value set here wins over the file,
            // so a server that accepts synthetic sessions has no database or
            // model provider to reach. The specs answer /api/** in the browser.
            ...BLANKED_SERVER_SECRETS,
          },
        },
      ],
})
