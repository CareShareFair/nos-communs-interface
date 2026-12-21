import { expect, type Locator, type Page, type Request } from '@playwright/test'

import { enableFeatureFlags } from '../support/featureFlags'

/** Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts). */
export const NEW_SEARCH_FEATURE_FLAG = 'new-search'

/** Generous: the dev server compiles a route on its first visit. */
const LOAD_TIMEOUT = 30_000

const isSaveSearch = (request: Request): boolean =>
  request.method() === 'POST' &&
  (request.postData() ?? '').includes('CreateSavedSearch')

/**
 * The new material search on `/pooling` (Epic COM-252) and the app chrome it relies on (nav
 * search field, context switcher). Selectors live here only; texts come from the fr catalog
 * (`src/translations/fr/messages.json`, keys `pooling.search.v2.*`).
 *
 * The flag is forced on per page by patching PostHog's answer (`enableFeatureFlags`): its
 * rollout in PostHog never decides what the suite sees.
 */
export class SearchPage {
  constructor(private readonly page: Page) {}

  // ── Locators ───────────────────────────────────────────────────────────────────────────

  /** Result rows: the links that open the quick preview. */
  readonly rows = (): Locator => this.page.locator('a[aria-haspopup="dialog"]')

  readonly navSearch = (): Locator =>
    this.page
      .getByRole('banner')
      .getByRole('combobox', { name: 'De quoi avez-vous besoin ?' })

  readonly facets = (): Locator =>
    this.page.getByRole('complementary', { name: 'Filtres' })

  readonly categories = (): Locator =>
    this.page.getByRole('region', { name: 'Catégories' })

  readonly chips = (): Locator =>
    this.page.getByRole('group', { name: 'Filtres actifs' })

  readonly views = (): Locator =>
    this.page.getByRole('group', { name: 'Affichage' }).first()

  readonly map = (): Locator =>
    this.page.getByRole('region', { name: 'Carte des résultats' })

  /** A pin or a group of pins of the map. */
  readonly markers = (): Locator =>
    this.map()
      .getByTestId('search-map-pin')
      .or(this.map().getByTestId('search-map-cluster'))

  readonly dialog = (): Locator => this.page.getByRole('dialog')

  /** The empty state's offer of an alert, which recaps the search (and whom it is for). */
  readonly emptyState = (): Locator =>
    this.page.getByRole('main').getByText('Ça peut attendre un peu ?')

  /** The trigger of the context switcher: "<kind> — <name>" (UserMenu). */
  readonly contextTrigger = (): Locator =>
    this.page
      .getByRole('banner')
      .getByRole('button', { name: /^(Personnel|Communauté|Réseau) — / })

  // ── Navigation ─────────────────────────────────────────────────────────────────────────

  /** Forces the flag on for this page, whatever its rollout in PostHog. */
  async enableFlag(): Promise<void> {
    await enableFeatureFlags(this.page, [NEW_SEARCH_FEATURE_FLAG])
  }

  /** Opens `/pooling` with the given URL parameters (the URL is the whole search). */
  async goto(params = ''): Promise<void> {
    await this.page.goto(`/pooling${params ? `?${params}` : ''}`)
    await expect(this.views()).toBeVisible({ timeout: LOAD_TIMEOUT })
  }

  /** Types a query in the nav search field and submits it. */
  async searchFor(term: string): Promise<void> {
    await this.navSearch().fill(term)
    await this.navSearch().press('Enter')
    await this.page.waitForURL(
      (url) =>
        url.pathname === '/pooling' && url.searchParams.get('q') === term,
      { timeout: LOAD_TIMEOUT }
    )
  }

  /** Empties the nav search field, which drops the query from the URL. */
  async clearQuery(): Promise<void> {
    await this.page
      .getByRole('banner')
      .getByRole('button', { name: 'Reset' })
      .click()
    await this.page.waitForURL((url) => !url.searchParams.has('q'))
  }

  async expectResults(): Promise<void> {
    await expect(this.rows().first()).toBeVisible({ timeout: LOAD_TIMEOUT })
  }

  /** The material pages the visible rows link to, in order. */
  async resultHrefs(): Promise<string[]> {
    await this.expectResults()
    return this.rows().evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')?.split('?')[0] ?? '')
    )
  }

  /** The texts of the chips of the active filters, in order. */
  async chipTexts(): Promise<string[]> {
    return this.chips()
      .getByRole('button', { name: /^Retirer le filtre / })
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute('aria-label') ?? '')
      )
  }

  // ── Facets ─────────────────────────────────────────────────────────────────────────────

  /**
   * Unfolds a section of the facets (its header button starts with the title) when it is
   * collapsed: only "Dates" and "Quantité" are open on a first visit.
   */
  async openFacetSection(title: string): Promise<void> {
    const header = this.facets().getByRole('button', {
      name: new RegExp(`^${title}`),
    })
    await expect(header).toBeVisible({ timeout: LOAD_TIMEOUT })
    if ((await header.getAttribute('aria-expanded')) === 'false') {
      await header.click()
    }
    await expect(header).toHaveAttribute('aria-expanded', 'true')
  }

  /** Ticks a category of the facet (the first one listed by default); returns its label. */
  async pickCategory(name?: string): Promise<string> {
    // The categories live in the "Périmètre" section, collapsed by default.
    await this.openFacetSection('Périmètre')
    const option = name
      ? this.categories().getByRole('checkbox', { name: new RegExp(name) })
      : this.categories().getByRole('checkbox').first()
    await expect(option).toBeVisible({ timeout: LOAD_TIMEOUT })
    const label = (await option.evaluate((input) => {
      const root = input.closest('label') ?? input.parentElement
      return root?.textContent ?? ''
    })) as string
    // The input is visually hidden: its label is what a person clicks.
    await option.locator('xpath=ancestor::label[1]').click()
    await expect(option).toBeChecked()
    await this.page.waitForURL(
      (url) => url.searchParams.getAll('cat').length > 0
    )
    return label.replace(/\d+$/, '').trim()
  }

  /** "Week-end prochain" of the dates facet: dates an indication of availability. */
  async pickNextWeekend(): Promise<void> {
    await this.facets()
      .getByRole('button', { name: 'Week-end prochain' })
      .click()
    await this.page.waitForURL(
      (url) => url.searchParams.has('from') && url.searchParams.has('to')
    )
  }

  async setQuantity(quantity: number): Promise<void> {
    const input = this.facets().getByRole('spinbutton', {
      name: 'Quantité recherchée',
    })
    await input.fill(String(quantity))
    await input.blur()
    await this.page.waitForURL(
      (url) => url.searchParams.get('qty') === String(quantity)
    )
  }

  async clearAllFilters(): Promise<void> {
    await this.chips().getByRole('button', { name: 'Tout effacer' }).click()
  }

  // ── Context ("for whom") ───────────────────────────────────────────────────────────────

  /** The app's context, as the Apollo middleware sends it (null: my own). */
  async contextIri(): Promise<string | null> {
    return this.page.evaluate(() => localStorage.getItem('contextIri'))
  }

  /**
   * Switches the app's global context from the header menu — what the search is made "for"
   * (COM-269): a community by its name, or `null` for myself. The URL of the page is kept.
   */
  async switchContext(circleName: string | null): Promise<void> {
    await expect(this.contextTrigger()).toBeVisible({ timeout: LOAD_TIMEOUT })
    await this.contextTrigger().click()
    const menu = this.page.getByRole('menu')
    if (circleName === null) {
      await menu.getByRole('menuitem', { name: /Moi \(/ }).click()
      await expect(this.contextTrigger()).toHaveAccessibleName(
        /^Personnel — /,
        {
          timeout: LOAD_TIMEOUT,
        }
      )
      return
    }
    // The communities of a network are folded under it: unfold them all.
    const unfold = menu.locator('[aria-label="Expand network contexts"]')
    while ((await unfold.count()) > 0) {
      await unfold.first().click()
    }
    await menu.getByRole('menuitem', { name: circleName }).click()
    await expect(this.contextTrigger()).toHaveAccessibleName(
      `Communauté — ${circleName}`,
      { timeout: LOAD_TIMEOUT }
    )
  }

  /** Back to my own context, whatever an earlier run or journey left. */
  async ensurePersonalContext(): Promise<void> {
    if ((await this.contextIri()) !== null) {
      await this.switchContext(null)
    }
  }

  // ── Views, preview, booking ────────────────────────────────────────────────────────────

  async switchView(name: 'Grille' | 'Carte'): Promise<void> {
    await this.views().getByRole('button', { name }).click()
    await expect(this.views().getByRole('button', { name })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  }

  /** Opens the preview of a row (the first by default) and waits until it is loaded. */
  async openPreview(row: Locator = this.rows().first()): Promise<void> {
    await row.click()
    // The toolbar's link to the full page shows while it loads: the details groups do not.
    await expect(
      this.dialog().getByRole('button', { name: 'Disponibilités' })
    ).toBeVisible({ timeout: LOAD_TIMEOUT })
  }

  async closePreview(): Promise<void> {
    await this.page.keyboard.press('Escape')
    await expect(this.dialog()).toBeHidden()
  }

  /** The preview's booking link ("Réserver", "Réserver pour …"). */
  readonly bookLink = (): Locator =>
    this.dialog().getByRole('link', { name: /^Réserver/ })

  /**
   * Opens the previews of the first rows one by one and leaves open the first that offers a
   * booking: not every result can be booked in every context.
   */
  async openBookablePreview(maxRows = 8): Promise<void> {
    await this.expectResults()
    const count = Math.min(await this.rows().count(), maxRows)
    for (let index = 0; index < count; index += 1) {
      await this.openPreview(this.rows().nth(index))
      if ((await this.bookLink().count()) > 0) {
        return
      }
      await this.closePreview()
    }
    throw new Error('No result of the search offers a booking')
  }

  // ── Share and save ─────────────────────────────────────────────────────────────────────

  /**
   * The link "Partager cette recherche" offers to copy (the menu of the "Enregistrer" split
   * button): the search itself. Closing the popover hands the focus back to the menu trigger.
   */
  async sharedLink(): Promise<string> {
    const more = this.page
      .getByRole('button', { name: "Plus d'actions d'enregistrement" })
      .first()
    await more.click()
    await this.page
      .getByRole('menuitem', { name: 'Partager cette recherche' })
      .click()
    const field = this.page.getByRole('textbox', {
      name: 'Lien de la recherche',
    })
    await expect(field).toBeVisible()
    const link = await field.inputValue()
    await this.page.keyboard.press('Escape')
    await expect(field).toBeHidden()
    await expect(more).toBeFocused()
    return link
  }

  /** Opens "Enregistrer" of the results line. */
  async openSaveDialog(): Promise<Locator> {
    await this.page
      .getByRole('button', { name: 'Enregistrer', exact: true })
      .first()
      .click()
    const dialog = this.page.getByRole('dialog', {
      name: 'Enregistrer cette recherche',
    })
    await expect(dialog).toBeVisible()
    return dialog
  }

  /**
   * Submits the open save dialog, the alert on or off, and returns the request that saved
   * the search and the id of the saved search (to delete it at the end of the run).
   */
  async submitSaveDialog(
    dialog: Locator,
    { alert }: { alert: boolean }
  ): Promise<{ request: Request; id: string }> {
    const box = dialog.getByRole('checkbox', {
      name: /M’alerter des nouveautés/,
    })
    if ((await box.isChecked()) !== alert) {
      // The input is visually hidden: its label is what a person clicks.
      await box.locator('xpath=ancestor::label[1]').click()
    }
    await expect(box).toBeChecked({ checked: alert })
    const saving = this.page.waitForRequest(isSaveSearch)
    await dialog
      .getByRole('button', { name: 'Enregistrer', exact: true })
      .click()
    const request = await saving
    const answer = (await (await request.response())?.json()) as {
      data?: {
        createMaterialSearchAlert?: { materialSearchAlert?: { id?: string } }
      }
    }
    const id = answer.data?.createMaterialSearchAlert?.materialSearchAlert?.id
    if (!id) {
      throw new Error('The search was not saved')
    }
    await expect(dialog).toBeHidden()
    return { request, id }
  }

  /**
   * Deletes a saved search through the API, with the headers the page saved it with: the run
   * leaves nothing in "Mes recherches" and no alert behind.
   */
  async deleteSavedSearch(saved: { request: Request; id: string }) {
    const headers = await saved.request.allHeaders()
    const response = await this.page.request.post(saved.request.url(), {
      headers: {
        'content-type': 'application/json',
        authorization: headers.authorization ?? '',
        ...(headers['x-communo-context-iri']
          ? { 'x-communo-context-iri': headers['x-communo-context-iri'] }
          : {}),
      },
      data: {
        query:
          'mutation E2eDeleteSavedSearch($id: ID!) { deleteMaterialSearchAlert(input: {id: $id}) { __typename } }',
        variables: { id: saved.id },
      },
    })
    expect(response.ok()).toBe(true)
  }
}
