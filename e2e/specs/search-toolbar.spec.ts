import type { Locator, Page } from '@playwright/test'

import { SearchPage } from '../pages/SearchPage'
import { expect, test } from '../support/test'

/**
 * The results toolbar on a phone (COM-260): its first row (chips, save) slides under the fixed
 * header while the rows scroll, so a control of that row reached with the keyboard must bring
 * the whole bar back into view instead of taking the focus behind the header (WCAG 2.4.11).
 */

/** Whether the element at the centre of `target` is `target` itself (or inside it). */
const isUncovered = (target: Locator): Promise<boolean> =>
  target.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2
    )
    return hit !== null && element.contains(hit)
  })

const saveButton = (page: Page): Locator =>
  page.getByRole('main').getByRole('button', { name: 'Enregistrer' })

test.describe('Search toolbar on a phone', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await new SearchPage(page).enableFlag()
  })

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`brings save back from under the header when it takes the focus (${reducedMotion} motion)`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion })
      const search = new SearchPage(page)
      await search.goto('q=chaise')
      await search.expectResults()

      await page.mouse.wheel(0, 600)
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(100)
      await expect.poll(() => isUncovered(saveButton(page))).toBe(false)

      // From the filters button of the sticky row, back to save.
      await page
        .getByRole('main')
        .getByRole('button', { name: /^Filtres/ })
        .focus()
      const save = saveButton(page)
      for (
        let i = 0;
        i < 4 && !(await save.evaluate((el) => el === document.activeElement));
        i++
      ) {
        await page.keyboard.press('Shift+Tab')
      }
      await expect(save).toBeFocused()
      await expect.poll(() => isUncovered(save)).toBe(true)
    })
  }
})
