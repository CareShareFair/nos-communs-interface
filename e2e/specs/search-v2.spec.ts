import type { Page, Request } from '@playwright/test'

import { testData } from '../fixtures/test-data'
import { SearchPage } from '../pages/SearchPage'
import { expectNoBlockingA11yViolations } from '../support/axe'
import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

/**
 * The new search end to end (Epic COM-252, US-29 / COM-286), on the development data: the
 * chairs of the « Maisons des associations » (Leny is a member of the one in Nantes) answer
 * « chaise »; Leny administers « Gétigné Collectif », a community context whose access differs
 * from his own.
 *
 * Every screen of the journey is audited with axe-core (WCAG A/AA, no critical or serious
 * violation): results and facets, map, preview, save dialog. The home is in `home-v2.spec.ts`.
 *
 * The run leaves nothing behind: the app's context is set back to Leny's own, the saved search
 * is deleted, and the material page is only opened on its period step (no request is sent).
 */

const CONTEXT_CIRCLE = testData.communities.getigneCollectif.name

/** The estimate the booking flow asks for once its selection is complete. */
const isEstimate = (request: Request): boolean =>
  request.method() === 'POST' &&
  (request.postData() ?? '').includes('availabilityPlanningEstimate')

/**
 * What the results line says and which pages the rows link to (as a set: with dates, the rows
 * that cover the need move up as their availability arrives), or null while loading.
 */
const resultsSignature = async (page: Page): Promise<string | null> => {
  const count = page
    .locator('main')
    .getByText(/^(\d+ résultats?|Aucun résultat)$/)
  if ((await count.count()) === 0) {
    return null
  }
  const hrefs = await page
    .locator('a[aria-haspopup="dialog"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')))

  return `${await count.first().textContent()} ${hrefs.sort().join(' ')}`
}

const settledSignature = async (page: Page): Promise<string> => {
  let signature: string | null = null
  await expect
    .poll(
      async () => {
        signature = await resultsSignature(page)
        return signature
      },
      { timeout: 30_000 }
    )
    .not.toBeNull()

  return signature ?? ''
}

/** Leaves the app in Leny's own context, whatever a journey (or an earlier run) left. */
const backToMyContext = async (searchPage: SearchPage) => {
  await searchPage.goto()
  await searchPage.ensurePersonalContext()
}

test.describe('New search, end to end (new-search flag, COM-286)', () => {
  test.describe.configure({ timeout: 300_000 })
  // Fail a step that waits for nothing rather than the whole run.
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test.beforeEach(async ({ searchPage }) => {
    await searchPage.enableFlag()
    await backToMyContext(searchPage)
  })

  test('search, filter, change context, map, preview, book, share, then save the empty search with its alert', async ({
    page,
    context,
    searchPage,
  }) => {
    let saved: Awaited<ReturnType<SearchPage['submitSaveDialog']>> | null = null

    try {
      await test.step('search « chaise » from the nav field', async () => {
        await searchPage.searchFor('chaise')
        await searchPage.expectResults()
        expect(await searchPage.resultHrefs()).toContainEqual(
          expect.stringMatching(/chaise/)
        )
        await expectNoBlockingA11yViolations(page, {
          screen: 'results and facets',
        })
      })

      await test.step('narrow by category, dates and quantity', async () => {
        const category = await searchPage.pickCategory()
        await expect(
          searchPage.chips().getByText(category, { exact: true })
        ).toBeVisible()
        await searchPage.pickNextWeekend()
        await searchPage.setQuantity(2)
        await searchPage.expectResults()
        expect(await searchPage.chipTexts()).toHaveLength(3)
      })

      await test.step(`searching for « ${CONTEXT_CIRCLE} » changes the results, the URL stays`, async () => {
        const mine = await settledSignature(page)
        const url = new URL(page.url())

        await searchPage.switchContext(CONTEXT_CIRCLE)
        // Settled on other results (count or rows), not merely loading.
        await expect
          .poll(
            async () => {
              const signature = await resultsSignature(page)
              return signature !== null && signature !== mine
            },
            { timeout: 30_000 }
          )
          .toBe(true)
        expect(new URL(page.url()).search).toBe(url.search)

        await searchPage.switchContext(null)
        await expect
          .poll(() => resultsSignature(page), { timeout: 30_000 })
          .toBe(mine)
      })

      await test.step('switch to the map', async () => {
        await searchPage.switchView('Carte')
        await page.waitForURL((url) => url.searchParams.get('view') === 'map')
        await expect(searchPage.map()).toBeVisible()
        await expect(searchPage.markers().first()).toBeVisible({
          timeout: 30_000,
        })
        await expectNoBlockingA11yViolations(page, { screen: 'map' })
      })

      await test.step('preview a result that can be booked', async () => {
        await searchPage.openBookablePreview()
        await page.waitForURL((url) => url.searchParams.has('preview'))
        await expectNoBlockingA11yViolations(page, {
          screen: 'preview',
          // Days that cannot be picked (past, unavailable): inactive, exempt from contrast.
          exclude: ['[data-inactive]'],
        })
      })

      await test.step('« Réserver » opens the material page pre-filled, « Retour » comes back', async () => {
        const search = new URL(page.url()).searchParams
        // Several units: the preview has a "Quantité" group (folded at first).
        const severalUnits =
          (await searchPage
            .dialog()
            .getByRole('button', { name: /^Quantité/ })
            .count()) > 0
        const href = (await searchPage.bookLink().getAttribute('href')) ?? ''
        const link = new URL(href, 'https://communo.test')
        expect(link.searchParams.get('book')).toBe('1')
        expect(link.searchParams.get('start')).toBe(search.get('from'))
        expect(link.searchParams.get('end')).toBe(search.get('to'))
        expect(link.searchParams.get('qty')).toBe(severalUnits ? '2' : null)

        const estimate = page.waitForRequest(isEstimate, { timeout: 60_000 })
        await searchPage.bookLink().click()
        await page.waitForURL((url) => url.pathname === link.pathname)
        await expect(page.getByText('Vérifiez la dispo')).toBeVisible({
          timeout: 60_000,
        })
        const variables = (await estimate).postDataJSON()?.variables ?? {}
        expect(variables.startDate).toContain(search.get('from'))
        expect(variables.endDate).toContain(search.get('to'))

        await page.getByRole('button', { name: 'Retour', exact: true }).click()
        await page.waitForURL(
          (url) =>
            url.pathname === '/pooling' &&
            url.searchParams.get('preview') === link.pathname.split('/').pop()
        )
        await expect(
          searchPage
            .dialog()
            .getByRole('link', { name: 'Voir la fiche complète' })
        ).toBeVisible({ timeout: 30_000 })
        await searchPage.closePreview()
      })

      await test.step('the shared link opens the same search, chips and results', async () => {
        const chips = await searchPage.chipTexts()
        const hrefs = await searchPage.resultHrefs()
        const link = await searchPage.sharedLink()
        expect(link).toBe(page.url())

        const other = await context.newPage()
        try {
          await enableFeatureFlags(other, ['new-search'])
          await other.goto(link)
          const reopened = new SearchPage(other)
          await reopened.expectResults()
          // Both pages name the category once their counters are in (a slug until then).
          await expect
            .poll(
              async () =>
                JSON.stringify(await reopened.chipTexts()) ===
                JSON.stringify(await searchPage.chipTexts()),
              { timeout: 30_000 }
            )
            .toBe(true)
          expect(await reopened.chipTexts()).toHaveLength(chips.length)
          expect((await reopened.resultHrefs()).sort()).toEqual(hrefs.sort())
        } finally {
          await other.close()
        }
      })

      await test.step('back to the empty search', async () => {
        await searchPage.clearAllFilters()
        await searchPage.clearQuery()
        const params = new URL(page.url()).searchParams
        for (const key of ['q', 'cat', 'from', 'to', 'qty']) {
          expect(params.has(key)).toBe(false)
        }
        expect(await searchPage.chipTexts()).toEqual([])
        await searchPage.expectResults()
      })

      await test.step('save the empty search with its alert', async () => {
        const dialog = await searchPage.openSaveDialog()
        await expect(
          dialog.getByRole('textbox', { name: 'Nom de la recherche' })
        ).toHaveValue('Toutes les nouveautés')
        await expect(
          dialog.getByText('Aucun critère : tout nouveau matériel accessible.')
        ).toBeVisible()
        await expectNoBlockingA11yViolations(page, { screen: 'save dialog' })

        saved = await searchPage.submitSaveDialog(dialog, { alert: true })
        await expect(
          page.locator('.Toastify').getByText('Recherche enregistrée')
        ).toBeVisible()
        const variables = saved.request.postDataJSON()?.variables ?? {}
        expect(variables.alertEnabled).toBe(true)
        // Saved in my own name: the context was set back before.
        expect(variables.contextIri ?? '').not.toMatch(/^\/circles\//)
      })
    } finally {
      if (saved) {
        await searchPage.deleteSavedSearch(saved)
      }
      await backToMyContext(searchPage)
    }
  })
})
