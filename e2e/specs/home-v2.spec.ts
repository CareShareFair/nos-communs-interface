import { expectNoBlockingA11yViolations } from '../support/axe'
import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

// Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts).
const NEW_SEARCH_FEATURE_FLAG = 'new-search'

test.describe('Connected home as the empty search (new-search flag)', () => {
  test.beforeEach(async ({ page }) => {
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
  })

  test('has no critical or serious accessibility violation (COM-286)', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(
      page.getByRole('heading', { level: 1, name: /Que cherchez-vous/ })
    ).toBeVisible({ timeout: 15_000 })
    // Every section in: the categories, then the communities and the new materials.
    await expect(
      page
        .getByRole('region', { name: 'Catégories populaires' })
        .getByRole('link')
        .first()
    ).toBeVisible({ timeout: 15_000 })
    await expect(
      page
        .getByRole('region', { name: 'Dans vos communautés', exact: true })
        .getByRole('listitem')
        .first()
    ).toBeVisible({ timeout: 15_000 })

    await expectNoBlockingA11yViolations(page, { screen: 'home' })
  })

  test('a popular category opens its search', async ({ page }) => {
    await page.goto('/')

    await expect(
      page.getByRole('heading', { level: 1, name: /Que cherchez-vous/ })
    ).toBeVisible({ timeout: 15_000 })

    const categories = page.getByRole('region', {
      name: 'Catégories populaires',
    })
    const firstCategory = categories.getByRole('link').first()
    await expect(firstCategory).toBeVisible({ timeout: 15_000 })
    const href = await firstCategory.getAttribute('href')
    expect(href).toMatch(/^\/pooling\?cat=[^&]+$/)

    await firstCategory.click()
    await page.waitForURL(
      (url) =>
        url.pathname === '/pooling' && url.searchParams.getAll('cat').length > 0
    )
  })

  test('keeps my bookings and links my communities to their search', async ({
    page,
  }) => {
    await page.goto('/')

    // Exact: "Nouveautés dans vos communautés" contains this name too.
    const communities = page.getByRole('region', {
      name: 'Dans vos communautés',
      exact: true,
    })
    // The tiles, not the "See all" of the heading (shown past a few communities).
    await expect(
      communities.getByRole('listitem').getByRole('link').first()
    ).toHaveAttribute('href', /^\/pooling\?in=c(:|%3A)[^&]+$/, {
      timeout: 15_000,
    })
    await expect(
      page.getByRole('heading', { name: /réservations/ }).first()
    ).toBeVisible()
  })

  test('new materials open their preview over the search they come from', async ({
    page,
  }) => {
    await page.goto('/')

    // Near my position when it is known, else the latest of my communities.
    const news = page.getByRole('region', {
      name: /^Nouveautés (près de chez vous|dans vos communautés)$/,
    })
    const firstCard = news.getByRole('listitem').getByRole('link').first()
    await expect(firstCard).toHaveAttribute('href', /^\/pooling\?.*preview=/, {
      timeout: 15_000,
    })
    // Named by its visible label and the section, the fuller wording as its description.
    const seeAll = await news
      .getByRole('link', {
        name: /^Tout voir Nouveautés/,
        description: /^Voir tous les matériels/,
      })
      .getAttribute('href')
    expect(seeAll).toMatch(/sort=newest/)

    await firstCard.click()
    await page.waitForURL(
      (url) => url.pathname === '/pooling' && url.searchParams.has('preview')
    )
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 15_000 })
  })
})
