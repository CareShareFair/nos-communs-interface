import { expect, type Page } from '@playwright/test'

import { config } from '../config'
import type { TestUser } from '../fixtures/test-data'

/**
 * Encapsulates the login screen. Selectors live here only, so a UI change is a
 * one-file fix instead of touching every spec that logs in.
 *
 * The screen shows email + password up front; SSO discovery only ADDS provider buttons under
 * "or continue with", so a plain credentials fill never has to wait for anything.
 */
export class LoginPage {
  constructor(private readonly page: Page) {}

  readonly emailInput = () => this.page.locator('input[type=email]')
  readonly passwordInput = () => this.page.locator('input[type=password]')
  /**
   * Scoped to the credentials submit only. Deliberately NOT a loose /connect|connecter/ match:
   * that would also hit the SSO provider buttons ("Se connecter avec X").
   */
  private readonly submitButton = () =>
    this.page.getByRole('button', { name: /^(Se connecter|Sign in)$/i })

  /** Green banner confirming the typed domain belongs to a known organization. */
  readonly agentDomainNotice = () => this.page.getByRole('status')

  /** Official ProConnect button, shown for an agent domain of a Collectivité network. */
  readonly proConnectButton = () =>
    this.page.getByRole('button', { name: /ProConnect/i })

  /**
   * Google pill in the providers row. Icon-only, so it is matched on its accessible name
   * ("Continue with Google"), which is also the tooltip text.
   */
  readonly googleSsoButton = () =>
    this.page.getByRole('button', { name: /google/i })

  /** Per-network connector button surfaced by email-domain SSO discovery. */
  readonly networkSsoButton = (name: string) =>
    this.page.getByRole('button', { name: new RegExp(name, 'i') })

  async goto(): Promise<void> {
    await this.page.goto(`${config.baseURL}/login`)
    await expect(this.emailInput()).toBeVisible()
  }

  async fill(user: Pick<TestUser, 'email' | 'password'>): Promise<void> {
    await this.emailInput().fill(user.email)
    await this.passwordInput().fill(user.password)
  }

  async submit(): Promise<void> {
    await this.submitButton().click()
  }

  /** Full happy-path login that waits until we've left /login. */
  async loginAs(user: Pick<TestUser, 'email' | 'password'>): Promise<void> {
    await this.goto()
    await this.fill(user)
    await this.submit()
    await this.page.waitForURL((url) => !url.pathname.includes('/login'), {
      timeout: 15_000,
    })
  }
}
