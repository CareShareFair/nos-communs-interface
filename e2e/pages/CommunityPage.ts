import { expect, type Page } from '@playwright/test'

import { config } from '../config'

/**
 * The community page (`/communities/:slug`) and its scoped material search
 * (CommunityMaterialsList). Selectors live here only.
 *
 * Texts come from the i18n catalog (fr) — kept in sync with
 * `src/translations/fr/messages.json`:
 *  - search placeholder : pooling.index.search.placeholder
 *  - result counter     : pooling.index.itemsFound ("{count} résultat(s)")
 *  - empty state title  : pooling.index.search.notFound.title
 */
export class CommunityPage {
  constructor(private readonly page: Page) {}

  // The header has a global search bar with the SAME placeholder, so every
  // locator is scoped to <main> to target the community's scoped search.
  private readonly main = () => this.page.getByRole('main')
  private readonly searchInput = () =>
    this.main().getByPlaceholder('De quoi avez-vous besoin ?')
  private readonly resultCounter = () =>
    this.main().getByText(/\d+\s+résultats?/)
  private readonly emptyStateTitle = () =>
    this.main().getByRole('heading', { name: "Zut, on n'a pas ça en stock." })

  /** Go straight to a community by slug (robust — no UI navigation). */
  async goto(slug: string): Promise<void> {
    await this.page.goto(`${config.baseURL}/communities/${slug}`)
    // Wait for the community content (not the header bar) to mount. Several
    // sequential queries (community → hierarchy → searchMaterials) run first.
    await expect(this.searchInput()).toBeVisible({ timeout: 15_000 })
  }

  /** Type a query. The component debounces 300ms; assertions auto-wait. */
  async search(term: string): Promise<void> {
    await this.searchInput().fill(term)
  }

  async expectHasResults(): Promise<void> {
    await expect(this.resultCounter()).toBeVisible({ timeout: 15_000 })
  }

  async expectNoResults(): Promise<void> {
    await expect(this.emptyStateTitle()).toBeVisible({ timeout: 15_000 })
  }
}
