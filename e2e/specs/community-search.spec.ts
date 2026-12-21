import { testData } from '../fixtures/test-data'
import { expect, test } from '../support/test'

const community = testData.communities.getigneCollectif

test.describe('Community material search', () => {
  test('navigates from the user menu to a community', async ({ page }) => {
    await page.goto('/')

    // Open the avatar menu, then "Mes communautés".
    await page
      .getByLabel(`avatar ${testData.users.leny.firstname}`)
      .first()
      .click()
    await page.getByRole('menuitem', { name: 'Mes communautés' }).click()
    await page.waitForURL(/\/my\/communities/)

    // Open the community from its card and land on its page.
    await page.locator(`a[href="/communities/${community.slug}"]`).click()
    await page.waitForURL(new RegExp(`/communities/${community.slug}`))
    // Scope to <main>: the header also has a search bar with the same placeholder.
    await expect(
      page.getByRole('main').getByPlaceholder('De quoi avez-vous besoin ?')
    ).toBeVisible({ timeout: 15_000 })
  })

  test('shows results, then an empty state for an unknown query', async ({
    communityPage,
  }) => {
    await communityPage.goto(community.slug)

    // The community is seeded with materials → the counter is shown.
    await communityPage.expectHasResults()

    // A query that matches nothing surfaces the empty state.
    await communityPage.search('zzz-objet-inexistant-123')
    await communityPage.expectNoResults()
  })
})
