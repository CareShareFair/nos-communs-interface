import { readFileSync } from 'node:fs'

import { expect, type Page, test } from '@playwright/test'

import { expectNoBlockingA11yViolations } from '../support/axe'

/**
 * The bookings list (list engine, admin redesign): read only, its state in the URL. Leny, the
 * shared session, is a platform admin. Recette: ADM-070 (status tiles and filter), ADM-071
 * (sort by end date, preview and its links), ADM-072 (CSV export).
 */

const SCREENSHOTS = process.env.E2E_SCREENSHOT_DIR

const table = (page: Page) => page.getByRole('table')
const rows = (page: Page) => table(page).locator('tbody tr')
const header = (page: Page, name: RegExp) =>
  table(page).getByRole('columnheader', { name })
const results = (page: Page) => page.locator('p[aria-live="polite"]')
const resultCount = async (page: Page) =>
  Number((await results(page).innerText()).replace(/\D/g, ''))
/** Column 5: « Statut »; column 8: « Fin » (no check boxes on this list). */
const cells = async (page: Page, column: number) =>
  (await rows(page).locator(`td:nth-child(${column})`).allInnerTexts()).map(
    (text) => text.trim()
  )
/** « 26/11/2026 » as a sortable « 20261126 ». */
const dayKey = (text: string) => text.split('/').reverse().join('')

const settled = async (page: Page) => {
  await expect(results(page)).toHaveText(/^\d+ résultats?$/, {
    timeout: 30_000,
  })
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, {
    timeout: 30_000,
  })
}

const openList = async (page: Page, path = '/admin/bookings') => {
  await page.goto(path)
  await expect(
    page.getByRole('heading', { name: 'Gestion des réservations' })
  ).toBeVisible({ timeout: 30_000 })
  await settled(page)
}

test.describe('Admin bookings list', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('a status tile counts what it shows; « Statut » filters with its count', async ({
    page,
  }) => {
    await openList(page)
    await expectNoBlockingA11yViolations(page, { screen: 'bookings list' })
    if (SCREENSHOTS) {
      const size = page.viewportSize()
      await page.setViewportSize({ width: 1680, height: 1000 })
      await page.screenshot({
        path: `${SCREENSHOTS}/admin-bookings-list.png`,
        fullPage: true,
      })
      if (size) await page.setViewportSize(size)
    }

    await test.step('« Confirmées »: the tile and the list count the same', async () => {
      const tile = page.getByRole('button', { name: /^Confirmées/ })
      await expect(tile).toHaveText(/\d+$/, { timeout: 15_000 })
      const tileCount = Number((await tile.innerText()).replace(/\D/g, ''))
      await tile.click()
      await expect(page).toHaveURL(/[?&]f=status\.in\.confirmed(&|$)/)
      await expect(tile).toHaveAttribute('aria-pressed', 'true')
      await settled(page)
      expect(await resultCount(page)).toBe(tileCount)
    })

    await test.step('« + Filtre » › « Statut » › « en attente »', async () => {
      await page.goto('/admin/bookings')
      await settled(page)
      await page.getByRole('button', { name: 'Filtre', exact: true }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Statut', exact: true }).click()
      const value = dialog.locator('label').filter({ hasText: /^en attente/ })
      await expect(value).toHaveText(/^en attente\s*\d+$/, { timeout: 15_000 })
      await expectNoBlockingA11yViolations(page, {
        screen: 'bookings status filter',
      })
      const facetCount = Number((await value.innerText()).replace(/\D/g, ''))
      await dialog.getByText('en attente', { exact: true }).click()
      await dialog.getByRole('button', { name: 'Appliquer' }).click()

      await expect(page).toHaveURL(/[?&]f=status\.in\.pending(&|$)/)
      await expect(results(page)).toHaveText(
        new RegExp(`^${facetCount} résultats?$`),
        { timeout: 15_000 }
      )
      await settled(page)
      if (facetCount > 0)
        expect(new Set(await cells(page, 5))).toEqual(new Set(['en attente']))
    })
  })

  test('sort by « Fin », open the preview and its links', async ({ page }) => {
    await openList(page)

    await test.step('« Fin » sorts on the server, ascending', async () => {
      await header(page, /^Fin/).getByRole('button').first().click()
      await expect(page).toHaveURL(/[?&]sort=endDate(&|$)/)
      await expect(header(page, /^Fin/)).toHaveAttribute(
        'aria-sort',
        'ascending'
      )
      await settled(page)
      await expect
        .poll(async () => {
          const days = (await cells(page, 8)).map(dayKey)
          return (
            days.length > 0 &&
            days.every((day, i) => i === 0 || days[i - 1] <= day)
          )
        })
        .toBe(true)
    })

    await test.step('the material name opens the preview, read only, with its links', async () => {
      const nameButton = rows(page).first().locator('button[data-peek-trigger]')
      const name = (await nameButton.innerText()).trim()
      await nameButton.click()
      const preview = page.getByRole('complementary', {
        name: `Aperçu de ${name}`,
      })
      await expect(preview).toBeVisible()
      await expect(page).toHaveURL(/[?&]peek=/)
      await expect(preview.getByText('Fin', { exact: true })).toBeVisible()
      await expect(
        preview.getByText(/^L’administration ne change jamais le statut/)
      ).toBeVisible()
      await expect(
        preview.getByRole('link', { name: 'Page du matériel' })
      ).toHaveAttribute('href', /^\/pooling\//)
      await expect(
        preview.getByRole('link', { name: 'Voir l’emprunteur' })
      ).toHaveAttribute('href', /^\/admin\/users\?.*peek=/)
      // No action changes a booking from here.
      await expect(
        preview.getByRole('button', { name: /Annuler|Confirmer|Refuser/ })
      ).toHaveCount(0)
      await expectNoBlockingA11yViolations(page, { screen: 'booking peek' })
      if (SCREENSHOTS)
        await page.screenshot({
          path: `${SCREENSHOTS}/admin-bookings-peek.png`,
        })
    })
  })

  test('export the list as CSV', async ({ page }) => {
    await openList(page)
    const downloading = page.waitForEvent('download', { timeout: 60_000 })
    await page.getByRole('button', { name: 'Exporter en CSV' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toMatch(/^admin-booking-.*\.csv$/)
    const content = readFileSync(await download.path(), 'utf8')
    const [firstLine] = content.split('\r\n')
    expect(firstLine).toBe(
      '﻿id;materialName;borrowerName;borrowerCommunity;ownerCommunity;status;overdue;pickedUp;startDate;endDate;createdAt;price;networkName'
    )
  })
})
