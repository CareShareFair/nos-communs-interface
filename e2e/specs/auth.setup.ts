import { expect, test as setup } from '@playwright/test'

import { config } from '../config'
import { testData } from '../fixtures/test-data'
import { LoginPage } from '../pages/LoginPage'

/**
 * Runs once as a dependency of the main projects (see playwright.config.ts).
 * Signs in through the real UI and persists the session to disk, so every other
 * spec starts already authenticated — no per-test UI login, no flaky waits.
 */
setup('authenticate', async ({ page }) => {
  const login = new LoginPage(page)
  await login.loginAs(testData.users.leny)

  // Sanity check: the auth cookie the app sets on success must be present.
  const cookies = await page.context().cookies()
  expect(cookies.find((c) => c.name === 'user')).toBeDefined()

  await page.context().storageState({ path: config.storageState })
})
