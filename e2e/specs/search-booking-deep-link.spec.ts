import type { Page, Request } from '@playwright/test'

import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

// Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts).
const NEW_SEARCH_FEATURE_FLAG = 'new-search'

/** Local `YYYY-MM-DD`, `days` from today: always in the future, whatever the run date. */
const dayFromToday = (days: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const pad = (value: number) => String(value).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** The estimate the booking flow asks for once its selection is complete. */
const isEstimate = (request: Request): boolean =>
  request.method() === 'POST' &&
  (request.postData() ?? '').includes('availabilityPlanningEstimate')

/**
 * Opens the preview of the result rows one by one and keeps the first that offers a booking
 * ("Réserver…") of several units — or, failing that, of a single one. Leaves it open.
 */
async function previewWithBooking(page: Page) {
  const rows = page.locator('a[aria-haspopup="dialog"]')
  await expect(rows.first()).toBeVisible({ timeout: 30_000 })
  const count = Math.min(await rows.count(), 10)
  const dialog = page.getByRole('dialog')
  const book = dialog.getByRole('link', { name: /^Réserver/ })
  let singleUnitRow: number | null = null

  const open = async (index: number) => {
    await rows.nth(index).click()
    // Loaded once its details groups are there (the toolbar shows while it loads).
    await expect(
      dialog.getByRole('button', { name: 'Disponibilités' })
    ).toBeVisible({ timeout: 15_000 })
  }
  const close = async () => {
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }

  for (let index = 0; index < count; index += 1) {
    await open(index)
    if ((await book.count()) > 0) {
      // Several units: the preview has a "Quantité" group (folded at first).
      if (
        (await dialog.getByRole('button', { name: /^Quantité/ }).count()) > 0
      ) {
        return { dialog, book, severalUnits: true }
      }
      singleUnitRow ??= index
    }
    await close()
  }
  if (singleUnitRow === null) {
    throw new Error('No result of the search offers a booking')
  }
  await open(singleUnitRow)

  return { dialog, book, severalUnits: false }
}

test.describe('Material page pre-filled from the search (COM-274)', () => {
  test.describe.configure({ timeout: 120_000 })

  test('"Réserver…" opens the period step with the dates and the quantity of the search', async ({
    page,
  }) => {
    const from = dayFromToday(21)
    const to = dayFromToday(22)
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
    // `mine=1`: the chairs of my own communities count, several units among them.
    await page.goto(`/pooling?q=chaise&mine=1&from=${from}&to=${to}&qty=2`)

    const { dialog, book, severalUnits } = await previewWithBooking(page)
    // The quantity searched for is the preview's starting point.
    if (severalUnits) {
      await dialog.getByRole('button', { name: /^Quantité/ }).click()
      await expect(dialog.getByRole('spinbutton')).toHaveValue('2')
    }

    const href = (await book.getAttribute('href')) ?? ''
    const link = new URL(href, 'https://communo.test')
    expect(link.searchParams.get('book')).toBe('1')
    expect(link.searchParams.get('start')).toBe(from)
    expect(link.searchParams.get('end')).toBe(to)
    expect(link.searchParams.get('qty')).toBe(severalUnits ? '2' : null)

    const estimate = page.waitForRequest(isEstimate, { timeout: 60_000 })
    await book.click()

    await page.waitForURL((url) => url.pathname === link.pathname)
    await expect(page.getByText('Vérifiez la dispo')).toBeVisible({
      timeout: 60_000,
    })
    // `book=1` is consumed once the step is open; the selection stays in the URL.
    await page.waitForURL((url) => !url.searchParams.has('book'))
    expect(new URL(page.url()).searchParams.get('start')).toBe(from)

    const variables = (await estimate).postDataJSON()?.variables ?? {}
    expect(variables.startDate).toContain(from)
    expect(variables.endDate).toContain(to)
    if (severalUnits) {
      expect(variables.quantity).toBe(2)
      await expect(page.getByRole('spinbutton').first()).toHaveValue('2')
    }

    // "Retour" of the period step comes back to the search, its preview open (COM-285).
    await page.getByRole('button', { name: 'Retour', exact: true }).click()
    await page.waitForURL(
      (url) =>
        url.pathname === '/pooling' &&
        url.searchParams.get('preview') === link.pathname.split('/').pop()
    )
    await expect(
      dialog.getByRole('link', { name: 'Voir la fiche complète' })
    ).toBeVisible({ timeout: 15_000 })
  })

  test('a material page without parameters is unchanged', async ({ page }) => {
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
    await page.goto('/pooling?q=chaise')
    const row = page.locator('a[aria-haspopup="dialog"]').first()
    await expect(row).toBeVisible({ timeout: 30_000 })
    const href = (await row.getAttribute('href')) ?? ''

    await page.goto(new URL(href, 'https://communo.test').pathname)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
      timeout: 60_000,
    })
    await expect(page.getByText('Vérifiez la dispo')).toHaveCount(0)
  })
})
