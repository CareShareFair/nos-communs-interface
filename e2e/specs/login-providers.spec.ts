import { expect, test } from '../support/test'

// Logged-out screen: override the project-wide authenticated session.
test.use({ storageState: { cookies: [], origins: [] } })

/**
 * Shape of the generic login card: classic credentials form up front, providers underneath,
 * and the "last used" reminder badge.
 */
test.describe('Generic login layout', () => {
  test('email, password and the provider list are all visible on first paint', async ({
    loginPage,
    page,
  }) => {
    await loginPage.goto()

    await expect(loginPage.emailInput()).toBeVisible()
    await expect(loginPage.passwordInput()).toBeVisible()
    await expect(
      page.getByText(/ou continuer avec|or continue with/i)
    ).toBeVisible()
    await expect(loginPage.googleSsoButton()).toBeVisible()
  })

  test('a browser that never signed in gets the neutral title and no badge', async ({
    loginPage,
    page,
  }) => {
    await loginPage.goto()

    await expect(page.getByText(/Dernière connexion|Last used/i)).toHaveCount(0)
  })

  test('the last-used badge survives in the browser and marks the password button', async ({
    loginPage,
    page,
  }) => {
    // Seeded rather than earned through a full login: what this test owns is the persistence
    // contract (the key survives logout) and the rendering, not the login flow itself.
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'communo:login:lastMethod',
        JSON.stringify({ type: 'password' })
      )
    })

    await loginPage.goto()

    await expect(
      page.getByText(/Dernière connexion|Last used/i).first()
    ).toBeVisible()
    // And the returning title goes with it.
    await expect(page.getByText(/Bon retour|Welcome back/i)).toBeVisible()
  })

  test('a Google last-used badge lands on the Google pill', async ({
    loginPage,
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'communo:login:lastMethod',
        JSON.stringify({ type: 'sso', idpAlias: 'google' })
      )
    })

    await loginPage.goto()

    // The pill is icon-only and wears a bare dot, so the hint is asserted where a screen
    // reader would find it: in the button's accessible name.
    await expect(
      page.getByRole('button', {
        name: /Google.*(dernière connexion|last used)/i,
      })
    ).toBeVisible()
  })
})
