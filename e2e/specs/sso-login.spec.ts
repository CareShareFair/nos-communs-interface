import type { Page } from '@playwright/test'

import { expect, test } from '../support/test'

// These specs exercise the logged-out login screen, so they must start
// logged OUT — override the project-wide authenticated session.
test.use({ storageState: { cookies: [], origins: [] } })

/**
 * Stubs ONLY the email-discovery query, so these tests are independent of back fixtures and of
 * whichever networks happen to have SSO configured. Every other GraphQL operation (e.g.
 * whatever /login fires on mount) passes through via route.continue().
 */
async function stubDiscovery(
  page: Page,
  option: Record<string, unknown> | null
): Promise<void> {
  await page.route('**/graphql', async (route) => {
    const body = route.request().postData() ?? ''
    if (body.includes('ssoIdentityProviderForEmail')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            byEmailSsoLoginOption: option
              ? { __typename: 'SsoLoginOption', ...option }
              : null,
          },
        }),
      })
      return
    }
    await route.continue()
  })
}

/**
 * ProConnect is gated behind the `sso-proconnect-franceconnect` PostHog flag, which is off for
 * anonymous visitors. Stubbing PostHog's decide endpoint is the only way to exercise those paths
 * without depending on a live flag rollout.
 */
async function enableStateSsoFlag(page: Page): Promise<void> {
  await page.route('**/decide**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        featureFlags: { 'sso-proconnect-franceconnect': true },
        flags: {
          'sso-proconnect-franceconnect': {
            key: 'sso-proconnect-franceconnect',
            enabled: true,
            variant: null,
          },
        },
      }),
    })
  })
}

test.describe('SSO login', () => {
  test('Google button redirects to Keycloak with kc_idp_hint=google', async ({
    page,
    loginPage,
  }) => {
    // The provider grid is visible from the first paint, next to the password form.
    await stubDiscovery(page, null)
    await loginPage.goto()
    await loginPage.emailInput().fill('someone@unknown-domain.test')

    const googleButton = loginPage.googleSsoButton()

    // When the Google IdP alias env is not configured for this run the pill is rendered as an
    // unavailable "coming soon" placeholder — skip rather than fail. Checked on the attribute
    // rather than isDisabled(): the pill uses aria-disabled so it stays reachable.
    if ((await googleButton.getAttribute('aria-disabled')) === 'true') {
      test.skip(
        true,
        'NEXT_PUBLIC_KEYCLOAK_GOOGLE_IDP_ALIAS not set for this e2e run'
      )
    }

    // Capture the Keycloak authorize request triggered by signinRedirect,
    // without completing the (impossible) external Google leg: Keycloak would
    // bounce this on to Google, which isn't reachable/scriptable in E2E.
    const authRequest = page.waitForRequest((req) =>
      req.url().includes('/protocol/openid-connect/auth')
    )
    await googleButton.click()
    const url = (await authRequest).url()

    expect(url).toContain('kc_idp_hint=google')
    expect(url).toContain('client_id=communo-frontend')
    expect(decodeURIComponent(url)).toContain('/auth/callback')
  })

  test('email domain discovery surfaces the network SSO button while typing (stubbed)', async ({
    page,
    loginPage,
  }) => {
    await stubDiscovery(page, {
      idpAlias: 'network-acme',
      kind: 'CustomOidc',
      displayName: 'ACME',
      networkSlug: 'acme',
      networkName: 'ACME',
      networkLogoUrl: null,
    })

    await loginPage.goto()
    // No blur: detection must happen during typing.
    await loginPage.emailInput().fill('user@acme.com')

    await expect(loginPage.networkSsoButton('ACME')).toBeVisible({
      timeout: 5_000,
    })
    await expect(loginPage.agentDomainNotice()).toContainText('@acme.com')
    // Discovery is additive: the credentials form stays fully usable next to the new button.
    await expect(loginPage.passwordInput()).toBeVisible()
  })

  test('a ProConnect domain surfaces the official ProConnect button (stubbed)', async ({
    page,
    loginPage,
  }) => {
    await enableStateSsoFlag(page)
    await stubDiscovery(page, {
      idpAlias: 'proconnect',
      kind: 'ProConnect',
      displayName: 'ProConnect',
      networkSlug: 'bplc',
      networkName: 'Bretagne Porte de Loire Communauté',
      networkLogoUrl: null,
    })

    await loginPage.goto()
    await loginPage.emailInput().fill('marie.durand@bplc.bzh')

    await expect(loginPage.proConnectButton()).toBeVisible({ timeout: 5_000 })
    // The page brands itself with the detected network.
    await expect(
      page.getByText('Bretagne Porte de Loire Communauté')
    ).toBeVisible()
  })

  test('the ProConnect button redirects to Keycloak with kc_idp_hint=proconnect and a login_hint', async ({
    page,
    loginPage,
  }) => {
    await enableStateSsoFlag(page)
    await stubDiscovery(page, {
      idpAlias: 'proconnect',
      kind: 'ProConnect',
      displayName: 'ProConnect',
      networkSlug: 'bplc',
      networkName: 'BPLC',
      networkLogoUrl: null,
    })

    await loginPage.goto()
    await loginPage.emailInput().fill('marie.durand@bplc.bzh')
    await expect(loginPage.proConnectButton()).toBeVisible({ timeout: 5_000 })

    const authRequest = page.waitForRequest((req) =>
      req.url().includes('/protocol/openid-connect/auth')
    )
    await loginPage.proConnectButton().click()
    const url = (await authRequest).url()

    expect(url).toContain('kc_idp_hint=proconnect')
    expect(decodeURIComponent(url)).toContain(
      'login_hint=marie.durand@bplc.bzh'
    )
  })

  test('a ProConnect domain shows nothing without the feature flag (default)', async ({
    page,
    loginPage,
  }) => {
    // No enableStateSsoFlag() here on purpose: this is what an ordinary visitor must see.
    await stubDiscovery(page, {
      idpAlias: 'proconnect',
      kind: 'ProConnect',
      displayName: 'ProConnect',
      networkSlug: 'bplc',
      networkName: 'Bretagne Porte de Loire Communauté',
      networkLogoUrl: null,
    })

    await loginPage.goto()
    await loginPage.emailInput().fill('marie.durand@bplc.bzh')

    await expect(loginPage.proConnectButton()).toHaveCount(0)
    await expect(loginPage.agentDomainNotice()).not.toContainText('bplc.bzh')

    // The regular credentials form is there as always.
    await expect(loginPage.passwordInput()).toBeVisible()
  })
})
