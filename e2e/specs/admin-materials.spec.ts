import { readFileSync } from 'node:fs'

import { expect, type Page, test } from '@playwright/test'

import { expectNoBlockingA11yViolations } from '../support/axe'

/**
 * The materials list (list engine, admin redesign): its state lives in the URL, the server
 * applies every filter and sort. Leny, the shared session, is a platform admin. Recette:
 * ADM-060 (status tiles and care quick filters), ADM-061 (sort, preview and its links),
 * ADM-062 (CSV export), ADM-066 (group by category).
 */

const table = (page: Page) => page.getByRole('table')
const rows = (page: Page) => table(page).locator('tbody tr')
const header = (page: Page, name: RegExp) =>
  table(page).getByRole('columnheader', { name })
const results = (page: Page) => page.locator('p[aria-live="polite"]')
/** Grouped by category: « 12 matériels · 17 appartenances ». */
const GROUPED_RESULTS = /^(\d+) matériels? · (\d+) appartenances?$/
const resultCount = async (page: Page) =>
  Number((await results(page).innerText()).replace(/\D/g, ''))
/** Column 6: « Statut » (after the check box, the name, the category, the owner, the network). */
const statusesOf = async (page: Page) =>
  (await rows(page).locator('td:nth-child(6)').allInnerTexts()).map((text) =>
    text.trim()
  )

const settled = async (page: Page) => {
  await expect(results(page)).toHaveText(/^\d+ résultats?$/, {
    timeout: 30_000,
  })
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, {
    timeout: 30_000,
  })
}

const openList = async (page: Page, path = '/admin/materials') => {
  await page.goto(path)
  await expect(
    page.getByRole('heading', { name: 'Gestion du matériel' })
  ).toBeVisible({ timeout: 30_000 })
  await settled(page)
}

test.describe('Admin materials list', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('the « Publiés » tile and the care quick filters narrow the list on the server', async ({
    page,
  }) => {
    await openList(page)
    await expectNoBlockingA11yViolations(page, { screen: 'materials list' })
    const all = await resultCount(page)

    await test.step('« Publiés »: every row reads « publié », with the count of its tile', async () => {
      const tile = page.getByRole('button', { name: /^Publiés\s*\d+$/ })
      await expect(tile).toHaveText(/\d+$/, { timeout: 15_000 })
      const count = Number((await tile.innerText()).replace(/\D/g, ''))
      await tile.click()
      await expect(page).toHaveURL(/[?&]f=status\.in\.published(&|$)/)
      await expect(tile).toHaveAttribute('aria-pressed', 'true')
      await settled(page)
      expect(await resultCount(page)).toBe(count)
      const statuses = await statusesOf(page)
      expect(statuses.length).toBeGreaterThan(0)
      expect(new Set(statuses)).toEqual(new Set(['publié']))
    })

    await test.step('« Sans photo » adds its clause, every row shows the badge', async () => {
      const shortcuts = page.getByRole('group', { name: 'Raccourcis' })
      await shortcuts.getByRole('button', { name: 'Sans photo' }).click()
      await expect(page).toHaveURL(/[?&]f=hasPhoto\.in\.false(&|$)/)
      await settled(page)
      expect(await resultCount(page)).toBeLessThanOrEqual(all)
      const count = await rows(page).count()
      if ((await resultCount(page)) > 0)
        await expect(
          rows(page).getByText('Sans photo', { exact: true })
        ).toHaveCount(count, { timeout: 15_000 })
    })

    await test.step('« Jamais réservés » is bookingsCount eq 0', async () => {
      const shortcuts = page.getByRole('group', { name: 'Raccourcis' })
      await shortcuts.getByRole('button', { name: 'Jamais réservés' }).click()
      await expect(page).toHaveURL(/[?&]f=bookingsCount\.eq\.0(&|$)/)
      await settled(page)
    })
  })

  test('sort by name, open the preview, follow its links', async ({ page }) => {
    await openList(page)

    await test.step('« Nom » sorts on the server, descending on a second click', async () => {
      const button = header(page, /^Nom/).getByRole('button').first()
      await button.click()
      await expect(page).toHaveURL(/[?&]sort=name(&|$)/)
      await button.click()
      await expect(page).toHaveURL(/[?&]sort=-name(&|$)/)
      await expect(header(page, /^Nom/)).toHaveAttribute(
        'aria-sort',
        'descending'
      )
      await settled(page)
    })

    const nameButton = rows(page).first().locator('button[data-peek-trigger]')
    const name = (await nameButton.innerText()).trim()
    const preview = page.getByRole('complementary', {
      name: `Aperçu de ${name}`,
    })

    await test.step('the name opens the preview with its key facts and links', async () => {
      await nameButton.click()
      await expect(preview).toBeVisible()
      await expect(page).toHaveURL(/[?&]peek=/)
      await expect(
        preview.getByText('Catégorie principale', { exact: true })
      ).toBeVisible()
      await expect(
        preview.getByRole('link', { name: 'Voir la page publique' })
      ).toHaveAttribute('href', /^\/pooling\//)
      await expectNoBlockingA11yViolations(page, { screen: 'material peek' })
    })

    await test.step('« Modifier » opens the admin edit page', async () => {
      await preview.getByRole('link', { name: 'Modifier' }).click()
      // The dev server compiles the edit route on its first visit: the URL changes only once
      // that page is ready, well beyond the default 5 s.
      await expect(page).toHaveURL(/\/admin\/materials\/[^/]+\/edit$/, {
        timeout: 30_000,
      })
    })
  })

  test('group by « Catégorie »: a material in two categories is in both groups', async ({
    page,
  }) => {
    await openList(page, '/admin/materials?sort=name')
    const groupHeaders = table(page).locator('tbody tr[data-group-header]')
    const materialRows = table(page).locator('tbody tr:not([data-group-header])')
    await page
      .getByRole('combobox', { name: 'Lignes par page' })
      .selectOption('100')
    await settled(page)

    await test.step('choose « Groupé par Catégorie »: materials and memberships', async () => {
      await page
        .getByRole('combobox', { name: 'Grouper par' })
        .selectOption({ label: 'Groupé par Catégorie' })
      await expect(page).toHaveURL(/[?&]group=category(&|$)/)
      await expect(results(page)).toHaveText(GROUPED_RESULTS, {
        timeout: 30_000,
      })
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, {
        timeout: 30_000,
      })
      const [, materials, memberships] =
        GROUPED_RESULTS.exec(await results(page).innerText()) ?? []
      expect(Number(materials)).toBeGreaterThan(0)
      expect(Number(memberships)).toBeGreaterThanOrEqual(Number(materials))
      await expect(groupHeaders.first()).toHaveText(
        /^.+ · \d+ matériels?( \(\d+ sur cette page\))?$/,
        { timeout: 15_000 }
      )
      await expect(materialRows.first()).toBeVisible()
    })

    // The material IRIs of a page in display order; one repeated is in two groups. The few
    // materials with two categories may sit on any page: look through the first ones.
    const pageIds = () =>
      materialRows
        .locator('button[data-peek-trigger]')
        .evaluateAll((buttons) =>
          buttons.map((button) => button.getAttribute('data-peek-trigger') ?? '')
        )
    let repeated: string | undefined
    for (let pageIndex = 0; pageIndex < 5 && !repeated; pageIndex++) {
      if (pageIndex > 0) {
        const next = page.getByRole('button', { name: 'Page suivante' })
        if (await next.isDisabled()) break
        await next.click()
        await expect(page).toHaveURL(new RegExp(`[?&]page=${pageIndex + 1}(&|$)`))
        await expect(results(page)).toHaveText(GROUPED_RESULTS)
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, {
          timeout: 30_000,
        })
      }
      const ids = await pageIds()
      repeated = ids.find((id, index) => ids.indexOf(id) !== index)
    }
    test.skip(
      !repeated,
      'No page of the grouped list shows a material in two categories in this database.'
    )

    await test.step('the same material heads two rows; checking one checks both', async () => {
      const rowsOf = materialRows.filter({
        has: page.locator(`button[data-peek-trigger="${repeated}"]`),
      })
      expect(await rowsOf.count()).toBeGreaterThanOrEqual(2)
      await rowsOf
        .first()
        .locator('[data-scope="checkbox"][data-part="control"]')
        .click()
      await expect(
        rowsOf.nth(1).getByRole('checkbox', { name: /^Sélectionner / })
      ).toBeChecked()
      await expect(page.getByText(/^1 sélectionné$/)).toBeVisible()
    })
  })

  test('export the list as CSV', async ({ page }) => {
    await openList(page)
    const downloading = page.waitForEvent('download', { timeout: 60_000 })
    await page.getByRole('button', { name: 'Exporter en CSV' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toMatch(/^admin-material-.*\.csv$/)
    const content = readFileSync(await download.path(), 'utf8')
    const [firstLine] = content.split('\r\n')
    expect(firstLine.startsWith('﻿id;name;slug;')).toBe(true)
    expect(firstLine.split(';')).toEqual(
      expect.arrayContaining(['status', 'hasPhoto', 'bookingsCount'])
    )
    // Multi-valued fields are not exported.
    expect(firstLine.split(';')).not.toContain('category')
  })
})
