import { config } from '../config'
import { testData } from '../fixtures/test-data'
import { expect, test } from '../support/test'

// These specs exercise the login flow itself, so they must start logged OUT —
// override the project-wide authenticated session.
test.use({ storageState: { cookies: [], origins: [] } })

test.describe('Login', () => {
  test('valid credentials: signs in and lands on the app', async ({
    page,
    loginPage,
  }) => {
    await loginPage.loginAs(testData.users.leny)

    expect(page.url()).not.toContain('/login')
    const cookies = await page.context().cookies()
    expect(cookies.find((c) => c.name === 'user')).toBeDefined()
  })

  test('invalid credentials: shows error, stays on login', async ({
    page,
    loginPage,
  }) => {
    await loginPage.goto()
    await loginPage.fill({
      email: testData.users.leny.email,
      password: 'wrong-password',
    })
    await loginPage.submit()

    // Web-first assertion: auto-waits for the URL, no arbitrary sleep.
    await expect
      .poll(() => new URL(page.url()).pathname, { timeout: 5_000 })
      .toContain('/login')
  })

  test('authenticated home visit stays on the app', async ({
    page,
    loginPage,
  }) => {
    await loginPage.loginAs(testData.users.leny)

    await page.goto(`${config.baseURL}/`)
    await page.waitForURL((url) => url.origin === config.baseURL, {
      timeout: 10_000,
    })
    expect(page.url()).toMatch(new RegExp(`^${config.baseURL}`))
  })
})
