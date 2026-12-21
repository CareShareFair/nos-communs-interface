import { testData } from '../fixtures/test-data'
import { expect, test } from '../support/test'

const community = testData.communities.getigneCollectif
const base = `/c/${community.slug}`

// The community configuration hub replaces the former single settings page.
// Leny owns Gétigné Collectif, so the hub is fully accessible.
test.describe('Community configuration hub', () => {
  test('keeps the main sidebar and shows the section sub-menu', async ({
    page,
  }) => {
    await page.goto(`${base}/settings`)

    // Main ProfileSidebar stays mounted (its "networks" workspace link).
    await expect(
      page.locator(`a[href="${base}/networks"]`).first()
    ).toBeVisible({ timeout: 30_000 })

    // Configuration sub-menu links (locale-independent, by href).
    await expect(
      page.locator(`a[href="${base}/settings/media"]`).first()
    ).toBeVisible({ timeout: 30_000 })
    await expect(
      page.locator(`a[href="${base}/settings/insurance"]`).first()
    ).toBeVisible()
    await expect(
      page.locator(`a[href="${base}/settings/booking-documents"]`).first()
    ).toBeVisible()
    await expect(
      page.locator(`a[href="${base}/members"]`).first()
    ).toBeVisible()

    // General page content is loaded (the name field holds the community name).
    await expect(page.locator('input[name="name"]').first()).toHaveValue(
      community.name,
      { timeout: 15_000 }
    )
  })

  test('renders each hub settings section', async ({ page }) => {
    for (const section of ['media', 'insurance', 'booking-documents']) {
      await page.goto(`${base}/settings/${section}`)
      await expect(page.locator('h2').first()).toBeVisible({ timeout: 30_000 })
    }
  })
})
