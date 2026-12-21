import { defineConfig, devices } from '@playwright/test'

import { config } from './e2e/config'

/**
 * Browser channel. Defaults to the system-installed Chrome (`chrome`), which
 * avoids downloading Playwright's bundled browsers — useful on OS versions they
 * don't yet ship binaries for. Override with E2E_CHANNEL (e.g. 'chromium' in CI
 * once `make e2e_install` has run).
 */
const BROWSER_CHANNEL = process.env.E2E_CHANNEL ?? 'chrome'

/**
 * See https://playwright.dev/docs/test-configuration.
 *
 * Architecture:
 *  - globalSetup resets the DB (fixtures reload) once before everything.
 *  - the `setup` project logs in once and saves the session (storageState).
 *  - browser projects depend on `setup` and reuse that session, so specs start
 *    authenticated. Specs that test the logged-out flow opt out via test.use().
 */
export default defineConfig({
  testDir: './e2e/specs',
  globalSetup: './e2e/global-setup.ts',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: config.baseURL,
    ignoreHTTPSErrors: true,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    // 1. Authenticate once, persist the session.
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: { channel: BROWSER_CHANNEL },
    },
    // 2. Real test projects reuse the saved session.
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: BROWSER_CHANNEL,
        storageState: config.storageState,
      },
      dependencies: ['setup'],
    },
    // Firefox/WebKit need Playwright's bundled browsers. Re-enable once they can
    // be installed on this host (`make e2e_install`):
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'], storageState: config.storageState },
    //   dependencies: ['setup'],
    // },
  ],

  /**
   * Auto-start the Next dev server unless one is already up (reuse it locally).
   * Disable with E2E_NO_WEBSERVER=1 when the front runs in Docker (make up).
   */
  webServer: process.env.E2E_NO_WEBSERVER
    ? undefined
    : {
        command: 'pnpm dev',
        url: config.baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
})
