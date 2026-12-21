import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

// Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts).
const NEW_SEARCH_FEATURE_FLAG = 'new-search'

test.describe('Search quick preview (new-search flag, COM-285)', () => {
  test.beforeEach(async ({ page }) => {
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
    await page.goto('/pooling')
  })

  // Result rows are the links that open the preview.
  const firstRow = (page: import('@playwright/test').Page) =>
    page.locator('a[aria-haspopup="dialog"]').first()

  // The href of a row fully in view (no scroll needed to click it). In the map view, the
  // rows scroll in their own column, shorter than the window: a row past its edges would be
  // scrolled into view by the click, moving the scroll the tests compare.
  const visibleRowHref = async (page: import('@playwright/test').Page) => {
    const href = await page.evaluate(() => {
      const rows = Array.from(
        document.querySelectorAll<HTMLAnchorElement>(
          'a[aria-haspopup="dialog"]'
        )
      )
      const column = document
        .getElementById('search-results-column')
        ?.getBoundingClientRect()
      const top = Math.max(120, (column?.top ?? 0) + 40)
      const bottom = Math.min(
        window.innerHeight - 40,
        (column?.bottom ?? window.innerHeight) - 40
      )
      const inView = rows.find((row) => {
        const box = row.getBoundingClientRect()
        return box.top > top && box.bottom < bottom
      })
      return inView?.getAttribute('href') ?? null
    })
    expect(href).not.toBeNull()
    return href ?? ''
  }

  // Expands the open preview (of the row of `href`) into the material page.
  const expandPreview = async (
    page: import('@playwright/test').Page,
    href: string
  ) => {
    await page
      .getByRole('dialog')
      .getByRole('link', { name: 'Voir la fiche complète' })
      .click()
    await page.waitForURL((url) => url.pathname === href)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
      timeout: 60_000,
    })
  }

  test('a click opens the preview in the URL; Escape closes it and gives the focus back', async ({
    page,
  }) => {
    const row = firstRow(page)
    await expect(row).toBeVisible({ timeout: 30_000 })
    const href = (await row.getAttribute('href')) ?? ''
    const slug = href.replace('/pooling/', '')

    await row.click()

    await page.waitForURL((url) => url.searchParams.get('preview') === slug)
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { level: 2 })).toBeVisible({
      timeout: 15_000,
    })
    await expect(
      dialog.getByRole('link', { name: 'Voir la fiche complète' })
    ).toHaveAttribute('href', href)

    await page.keyboard.press('Escape')

    await expect(dialog).toBeHidden()
    await page.waitForURL((url) => !url.searchParams.has('preview'))
    await expect(row).toBeFocused()
  })

  test('the toolbar expands the preview into the page; Back returns to the open preview (COM-285)', async ({
    page,
  }) => {
    const row = firstRow(page)
    await expect(row).toBeVisible({ timeout: 30_000 })
    const href = (await row.getAttribute('href')) ?? ''
    const slug = href.replace('/pooling/', '')

    await row.click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('link', { name: 'Voir la fiche complète' }).click()

    await page.waitForURL((url) => url.pathname === href)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({
      timeout: 60_000,
    })

    // No "Retour à la recherche" of its own: the browser's Back (or the "Retour" of a period
    // step the preview opened) lands on the open preview. The breadcrumb names the catalogue.
    await expect(
      page.getByRole('button', { name: 'Retour à la recherche' })
    ).toHaveCount(0)
    await expect(
      page.getByRole('link', { name: 'Catalogue', exact: true })
    ).toHaveAttribute('href', '/pooling')
    await page.goBack()
    await page.waitForURL((url) => url.searchParams.get('preview') === slug)
    await expect(
      dialog.getByRole('link', { name: 'Voir la fiche complète' })
    ).toBeVisible({ timeout: 15_000 })

    await dialog.getByRole('button', { name: "Fermer l'aperçu" }).click()
    await expect(dialog).toBeHidden()
  })

  test('back from the page, the search keeps its scroll and the focus finds the row again (COM-285)', async ({
    page,
  }) => {
    await expect(firstRow(page)).toBeVisible({ timeout: 30_000 })
    await page.evaluate(() => window.scrollTo({ top: 1100 }))
    const before = await page.evaluate(() => window.scrollY)
    expect(before).toBeGreaterThan(300)
    const href = await visibleRowHref(page)
    const slug = href.replace('/pooling/', '')

    await page.locator(`a[aria-haspopup="dialog"][href="${href}"]`).click()
    await expandPreview(page, href)
    await page.goBack()
    await page.waitForURL((url) => url.searchParams.get('preview') === slug)
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 15_000 })
      .toBeGreaterThan(before - 10)
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(before + 10)

    // Again from the preview the search came back with.
    await expandPreview(page, href)
    await page.goBack()
    await page.waitForURL((url) => url.searchParams.get('preview') === slug)
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 15_000 })
      .toBeGreaterThan(before - 10)

    // The search mounted again: no trigger to go back to, but the row of the result.
    await page
      .getByRole('dialog')
      .getByRole('button', { name: "Fermer l'aperçu" })
      .click()
    await expect(
      page.locator(`a[aria-haspopup="dialog"][href="${href}"]`)
    ).toBeFocused()
  })

  test('back from the page, the map view keeps the scroll of its column (COM-285)', async ({
    page,
  }) => {
    await page.goto('/pooling?view=map')
    const column = page.locator('#search-results-column')
    await expect(
      column.locator('a[aria-haspopup="dialog"]').first()
    ).toBeVisible({ timeout: 30_000 })
    await column.evaluate((element) => element.scrollTo({ top: 1200 }))
    const before = await column.evaluate((element) => element.scrollTop)
    expect(before).toBeGreaterThan(300)
    const href = await visibleRowHref(page)

    await page.locator(`a[aria-haspopup="dialog"][href="${href}"]`).click()
    await expandPreview(page, href)
    await page.goBack()
    await page.waitForURL((url) => url.searchParams.has('preview'))

    await expect
      .poll(() => column.evaluate((element) => element.scrollTop), {
        timeout: 15_000,
      })
      .toBeGreaterThan(before - 10)
  })

  // The details fold into groups, only the availability open: on a laptop screen, and in the
  // bottom sheet of a phone, the whole preview (header, picture, groups, booking action) shows
  // without scrolling (COM-285).
  for (const [slug, groups] of [
    // Several units, a reference: every group.
    [
      'chaise-pliante',
      ['Disponibilités', 'Tarification', 'Quantité', 'Caractéristiques'],
    ],
    // A single unit and a pricing grid: no quantity to pick.
    [
      'vehicule-5-places',
      ['Disponibilités', 'Tarification', 'Caractéristiques'],
    ],
  ] as const) {
    for (const [width, height] of [
      [1280, 900],
      [390, 844],
    ] as const) {
      test(`the preview of ${slug} fits a ${width}×${height} window without scrolling`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height })
        await page.goto(`/pooling?preview=${slug}`)
        const dialog = page.getByRole('dialog')
        const availability = dialog.getByRole('button', {
          name: 'Disponibilités',
        })
        await expect(availability).toBeVisible({ timeout: 30_000 })

        const triggers = dialog.locator('[data-part="item-trigger"]')
        await expect(triggers).toHaveCount(groups.length)
        for (const [index, group] of groups.entries()) {
          await expect(triggers.nth(index)).toContainText(group)
          await expect(triggers.nth(index)).toHaveAttribute(
            'aria-expanded',
            index === 0 ? 'true' : 'false'
          )
        }
        await expect(dialog.getByText('Retrait', { exact: true })).toHaveCount(
          0
        )

        const body = dialog.locator('.chakra-drawer__body')
        await expect
          .poll(() =>
            body.evaluate(
              (element) => element.scrollHeight - element.clientHeight
            )
          )
          .toBeLessThanOrEqual(0)
        await expect(
          dialog.getByRole('link', { name: /^Réserver/ })
        ).toBeInViewport()
      })
    }
  }

  test('the toolbar offers the full page through a single link', async ({
    page,
  }) => {
    await page.goto('/pooling?preview=chaise-pliante')
    const toolbar = page.getByTestId('search-preview-toolbar')
    await expect(
      toolbar.getByRole('link', { name: 'Voir la fiche complète' })
    ).toBeVisible({ timeout: 30_000 })
    await expect(toolbar.getByRole('link')).toHaveCount(1)
  })

  test('Ctrl+click still opens the listing in a new tab', async ({
    page,
    context,
  }) => {
    const row = firstRow(page)
    await expect(row).toBeVisible({ timeout: 30_000 })
    const href = (await row.getAttribute('href')) ?? ''

    const [tab] = await Promise.all([
      context.waitForEvent('page'),
      row.click({ modifiers: ['ControlOrMeta'] }),
    ])

    await tab.waitForURL((url) => url.pathname === href)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await tab.close()
  })
})
