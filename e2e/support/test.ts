import { test as base } from '@playwright/test'

import { CommunityPage } from '../pages/CommunityPage'
import { LoginPage } from '../pages/LoginPage'
import { SearchPage } from '../pages/SearchPage'

/**
 * Project-wide `test` with Page Objects injected as fixtures. Import this
 * instead of `@playwright/test` in specs:
 *
 *   import { test, expect } from '../support/test'
 *   test('…', async ({ loginPage }) => { … })
 *
 * Most specs run already authenticated (storageState is set at the project
 * level in playwright.config.ts), so they don't even need loginPage. As new
 * journeys land, register their Page Objects here.
 */
interface Fixtures {
  loginPage: LoginPage
  communityPage: CommunityPage
  searchPage: SearchPage
}

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page))
  },
  communityPage: async ({ page }, use) => {
    await use(new CommunityPage(page))
  },
  searchPage: async ({ page }, use) => {
    await use(new SearchPage(page))
  },
})

export { expect } from '@playwright/test'
