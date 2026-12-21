import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

// Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts).
const NEW_SEARCH_FEATURE_FLAG = 'new-search'

/** A local day `days` from today, as the date field takes it. */
const dayFromToday = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

test.describe('Search dates and quantity (new-search flag, COM-272)', () => {
  test.beforeEach(async ({ page }) => {
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
    await page.goto('/pooling')
  })

  test('a date and a quantity tell each result whether it covers the need, without filtering', async ({
    page,
  }) => {
    const rows = page.locator('a[aria-haspopup="dialog"]')
    await expect(rows.first()).toBeVisible({ timeout: 30_000 })
    const listed = await rows.count()
    // Within the two months the calendar opens on.
    const from = dayFromToday(10)

    // The range calendar: a single day picked is the start and the end.
    await page.getByTestId('search-facet-dates').click()
    const calendar = page.getByRole('application', {
      name: 'Calendrier des dates',
    })
    await expect(calendar).toBeVisible()
    await calendar
      .locator(
        `[data-part="table-cell-trigger"][data-value="${from}"]:not([data-outside-range])`
      )
      .click()
    await calendar.getByRole('button', { name: 'Appliquer' }).click()
    await expect(calendar).toBeHidden()
    const quantity = page.getByRole('spinbutton', {
      name: 'Quantité recherchée',
    })
    await quantity.fill('3')
    await quantity.press('Tab')

    await page.waitForURL(
      (url) =>
        url.searchParams.get('from') === from &&
        url.searchParams.get('qty') === '3'
    )
    await expect(
      page.getByRole('button', { name: 'Retirer le filtre × 3' })
    ).toBeVisible()
    await expect(
      page.getByText('les matériels indisponibles restent listés')
    ).toBeVisible()

    // Every row of the page tells its availability at the date; none left the list.
    const pills = page.getByTestId('search-result-availability')
    await expect(pills.first()).toHaveText(
      /\d+ dispo|Indisponible|Disponibilité inconnue/,
      { timeout: 15_000 }
    )
    await expect(rows).toHaveCount(listed)
    await expect(pills).toHaveCount(listed)
    await expect(pills.filter({ hasText: /disponibles?$/ })).toHaveCount(0)

    // "Flexible dates" clears the dates: the rows count their units again.
    await page.getByRole('button', { name: 'Dates souples' }).click()
    await page.waitForURL((url) => !url.searchParams.has('from'))
    await expect(pills.filter({ hasText: /dispo$|Indisponible/ })).toHaveCount(
      0
    )
  })
})
