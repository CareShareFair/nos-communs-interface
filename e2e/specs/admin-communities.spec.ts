import { readFileSync } from 'node:fs'

import { expect, type Page, test } from '@playwright/test'

import { expectNoBlockingA11yViolations } from '../support/axe'

/**
 * The communities list (list engine, admin redesign): its state lives in the URL, its counters
 * open the users they count. Leny, the shared session, is a platform admin. Recette: ADM-042
 * (vitality filter and tiles), ADM-043 (sort a counter, preview, members), ADM-044 (CSV export).
 */

const SCREENSHOTS = process.env.E2E_SCREENSHOT_DIR

const table = (page: Page) => page.getByRole('table')
const rows = (page: Page) => table(page).locator('tbody tr')
const header = (page: Page, name: RegExp) =>
  table(page).getByRole('columnheader', { name })
const results = (page: Page) => page.locator('p[aria-live="polite"]')
const resultCount = async (page: Page) =>
  Number((await results(page).innerText()).replace(/\D/g, ''))
/** Column 6: « Membres » (no check boxes on this list). */
const membersOf = async (page: Page) =>
  (await rows(page).locator('td:nth-child(6)').allInnerTexts()).map((text) =>
    Number(text.trim())
  )

const settled = async (page: Page) => {
  await expect(results(page)).toHaveText(/^\d+ résultats?$/, {
    timeout: 30_000,
  })
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, {
    timeout: 30_000,
  })
}

const openList = async (page: Page, path = '/admin/communities') => {
  await page.goto(path)
  await expect(
    page.getByRole('heading', { name: 'Gestion des communautés' })
  ).toBeVisible({ timeout: 30_000 })
  await settled(page)
}

test.describe('Admin communities list', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('« Vitalité » filters with the count it showed, as its tile does', async ({
    page,
  }) => {
    await openList(page)
    await expectNoBlockingA11yViolations(page, { screen: 'communities list' })
    if (SCREENSHOTS) {
      // Wide enough for every column, then back to the size the steps run at.
      const size = page.viewportSize()
      await page.setViewportSize({ width: 1680, height: 1000 })
      await page.screenshot({
        path: `${SCREENSHOTS}/admin-communities-list.png`,
        fullPage: true,
      })
      if (size) await page.setViewportSize(size)
    }

    await test.step('« + Filtre » › « Vitalité » › « en sommeil »', async () => {
      await page.getByRole('button', { name: 'Filtre', exact: true }).click()
      const dialog = page.getByRole('dialog')
      await dialog
        .getByRole('button', { name: 'Vitalité', exact: true })
        .click()
      const value = dialog.locator('label').filter({ hasText: /^en sommeil/ })
      await expect(value).toHaveText(/^en sommeil\s*\d+$/, { timeout: 15_000 })
      await expectNoBlockingA11yViolations(page, {
        screen: 'communities vitality filter',
      })
      const facetCount = (await value.innerText()).replace(/\D/g, '')
      await dialog.getByText('en sommeil', { exact: true }).click()
      await dialog.getByRole('button', { name: 'Appliquer' }).click()

      await expect(page).toHaveURL(/[?&]f=vitality\.in\.asleep(&|$)/)
      await expect(results(page)).toHaveText(
        new RegExp(`^${facetCount} résultats?$`),
        { timeout: 15_000 }
      )
      // The tile, not the view nor the quick filter of the same words: it shows a count.
      const tile = page.getByRole('button', { name: /^En sommeil\s*\d+$/ })
      await expect(tile).toHaveAttribute('aria-pressed', 'true')
      await expect(tile).toHaveText(new RegExp(`${facetCount}$`), {
        timeout: 15_000,
      })
    })

    await test.step('every row of the list reads « en sommeil »', async () => {
      await settled(page)
      const states = await rows(page).locator('td:nth-child(5)').allInnerTexts()
      expect(states.length).toBeGreaterThan(0)
      expect(new Set(states.map((state) => state.trim()))).toEqual(
        new Set(['en sommeil'])
      )
    })
  })

  test('sort by « Membres », open the preview, go to its members', async ({
    page,
  }) => {
    await openList(page)

    await test.step('« Membres » sorts on the server, descending on a second click', async () => {
      const button = header(page, /^Membres/)
        .getByRole('button')
        .first()
      await button.click()
      await expect(page).toHaveURL(/[?&]sort=membersCount(&|$)/)
      await button.click()
      await expect(page).toHaveURL(/[?&]sort=-membersCount(&|$)/)
      await settled(page)
      await expect
        .poll(async () => {
          const counts = await membersOf(page)
          return (
            counts.length > 0 &&
            counts.every((count, i) => i === 0 || counts[i - 1] >= count)
          )
        })
        .toBe(true)
    })

    const nameButton = rows(page).first().locator('button[data-peek-trigger]')
    const name = (await nameButton.innerText()).trim()
    const preview = page.getByRole('complementary', {
      name: `Aperçu de ${name}`,
    })
    let members = 0

    await test.step('the name opens the preview with its key facts', async () => {
      await nameButton.click()
      await expect(preview).toBeVisible()
      await expect(page).toHaveURL(/[?&]peek=/)
      await expect(
        preview.getByText('Demandes en attente', { exact: true })
      ).toBeVisible()
      members = Number(
        await preview.getByRole('link', { name: /membres? de / }).innerText()
      )
      expect(members).toBeGreaterThan(0)
      await expectNoBlockingA11yViolations(page, { screen: 'community peek' })
      if (SCREENSHOTS)
        await page.screenshot({
          path: `${SCREENSHOTS}/admin-communities-peek.png`,
        })
    })

    await test.step('« Voir ses membres »: the users list has the count it showed', async () => {
      await preview.getByRole('link', { name: 'Voir ses membres' }).click()
      await expect(page).toHaveURL(/\/admin\/users\?.*f=community\.in\./)
      await expect(
        page.getByRole('heading', { name: 'Gestion des utilisateurs' })
      ).toBeVisible({ timeout: 30_000 })
      await settled(page)
      expect(await resultCount(page)).toBe(members)
    })
  })

  test('export the list as CSV', async ({ page }) => {
    await openList(page)
    const downloading = page.waitForEvent('download', { timeout: 60_000 })
    await page.getByRole('button', { name: 'Exporter en CSV' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toMatch(/^admin-community-.*\.csv$/)
    const content = readFileSync(await download.path(), 'utf8')
    const [firstLine] = content.split('\r\n')
    expect(firstLine).toBe(
      '﻿id;name;slug;city;type;indexable;disabled;createdAt;networkName;networkSlug;membersCount;pendingMembershipRequestsCount;materialsCount;vitality'
    )
  })
})
