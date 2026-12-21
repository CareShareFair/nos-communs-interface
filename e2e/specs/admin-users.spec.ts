import { readFileSync } from 'node:fs'

import { expect, type Page, test } from '@playwright/test'

import { expectNoBlockingA11yViolations } from '../support/axe'

/**
 * The users list (list engine, admin redesign lot 1): its whole state lives in the URL.
 * Leny, the shared session, is a platform admin. Recette: ADM-017 (filters, sort, link),
 * ADM-019 (saved views), ADM-021 (selection across pages), ADM-023 (group by), ADM-024 (side
 * preview), ADM-025 (CSV export), ADM-035 (filter by community), ADM-036 (group by community).
 */

const SCREENSHOTS = process.env.E2E_SCREENSHOT_DIR

const table = (page: Page) => page.getByRole('table')
const rows = (page: Page) => table(page).locator('tbody tr')
const header = (page: Page, name: string) =>
  table(page).getByRole('columnheader', { name })
const results = (page: Page) => page.locator('p[aria-live="polite"]')

/** The postal codes of the page, in display order (`-` for none). Column 1 is the checkbox. */
const postalCodes = async (page: Page) =>
  (await rows(page).locator('td:nth-child(4)').allInnerTexts()).map(
    (text) => text.trim().split(' ')[0]
  )

/** The number in « 12 résultats ». */
const resultCount = async (page: Page) =>
  Number((await results(page).innerText()).replace(/\D/g, ''))

/** The e-mail of each row, which identifies it. */
const emails = async (page: Page) =>
  rows(page).locator('td:nth-child(3) p:nth-child(2)').allInnerTexts()

/** The list has settled: a count, and no dimmed previous page. */
const settled = async (page: Page) => {
  await expect(results(page)).toHaveText(/^\d+ résultats?$/, {
    timeout: 30_000,
  })
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
}

/** Grouped by community: « 12 personnes · 17 appartenances ». */
const GROUPED_RESULTS = /^(\d+) personnes? · (\d+) appartenances?$/

const openList = async (page: Page, path = '/admin/users') => {
  await page.goto(path)
  await expect(
    page.getByRole('heading', { name: 'Gestion des utilisateurs' })
  ).toBeVisible({ timeout: 30_000 })
  await expect(
    page.getByRole('searchbox', { name: 'Rechercher' })
  ).toBeVisible()
}

test.describe('Admin users list', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('filter, sort, share the link, go back', async ({ page, context }) => {
    await openList(page)
    // The table shows its headers and a loading row first: wait for the count.
    await expect(results(page)).toHaveText(/^\d+ résultats?$/, {
      timeout: 30_000,
    })
    const total = await results(page).innerText()

    await test.step('filter by « Compte est désactivé » from « + Filtre »', async () => {
      await page.getByRole('button', { name: 'Filtre', exact: true }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Compte', exact: true }).click()
      await expectNoBlockingA11yViolations(page, { screen: 'filter popover' })
      // Each value shows its count, served by the facets of the current list.
      const value = dialog.locator('label').filter({ hasText: /^désactivé/ })
      await expect(value).toHaveText(/^désactivé\s*\d+$/, { timeout: 15_000 })
      const facetCount = (await value.innerText()).replace(/\D/g, '')
      await dialog.getByText('désactivé', { exact: true }).click()
      await dialog.getByRole('button', { name: 'Appliquer' }).click()

      await expect(
        page.getByRole('button', {
          name: 'Modifier le filtre « Compte est désactivé »',
        })
      ).toBeVisible()
      await expect(page).toHaveURL(/[?&]f=enabled\.in\.false(&|$)/)
      const tile = page.getByRole('button', { name: /^Désactivés/ })
      await expect(tile).toHaveAttribute('aria-pressed', 'true')
      // The list and its tile count the same users.
      await expect(tile).toHaveText(/\d/, { timeout: 15_000 })
      const tileCount = (await tile.innerText()).replace(/\D/g, '')
      expect(tileCount).not.toBe('')
      await expect(results(page)).toHaveText(
        new RegExp(`^${tileCount} résultats?$`),
        {
          timeout: 15_000,
        }
      )
      // …and so does the count the value showed before it was applied.
      expect(facetCount).toBe(tileCount)
    })

    await test.step('remove the chip: the full list is back', async () => {
      await page
        .getByRole('button', {
          name: 'Retirer le filtre « Compte est désactivé »',
        })
        .click()
      await expect(page).not.toHaveURL(/f=enabled/)
      await expect(results(page)).toHaveText(total)
      // Focus is not lost with the chip: it lands on « + Filtre ».
      await expect(
        page.getByRole('button', { name: 'Filtre', exact: true })
      ).toBeFocused()
    })

    await test.step('« Nom ne contient pas » is the complement of « Nom contient »', async () => {
      const all = await resultCount(page)
      await page.getByRole('button', { name: 'Filtre', exact: true }).click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: 'Nom', exact: true }).click()
      await dialog.getByRole('textbox', { name: 'Valeur' }).fill('e')
      await dialog.getByRole('button', { name: 'Appliquer' }).click()
      await expect(page).toHaveURL(/[?&]f=lastname\.contains\.e(&|$)/)
      // Empty while the count loads: wait for the new one.
      await expect(results(page)).not.toHaveText(total, { timeout: 15_000 })
      await expect(results(page)).toHaveText(/^\d+ résultats?$/)
      const containing = await resultCount(page)

      await page
        .getByRole('button', { name: 'Modifier le filtre « Nom contient e »' })
        .click()
      await page
        .getByRole('dialog')
        .getByRole('combobox', { name: 'Condition' })
        .selectOption({ label: 'ne contient pas' })
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Appliquer' })
        .click()
      await expect(page).toHaveURL(/[?&]f=lastname\.not_contains\.e(&|$)/)
      // The edited chip replaced the old one, and has the focus (WCAG 2.4.3).
      await expect(
        page.getByRole('button', {
          name: 'Modifier le filtre « Nom ne contient pas e »',
        })
      ).toBeFocused()
      // Every user is in exactly one of the two lists.
      await expect
        .poll(async () => (await resultCount(page)) + containing, {
          timeout: 15_000,
        })
        .toBe(all)

      await page
        .getByRole('button', {
          name: 'Retirer le filtre « Nom ne contient pas e »',
        })
        .click()
      await expect(results(page)).toHaveText(total)
    })

    await test.step('sort by location, then add a secondary sort with Shift', async () => {
      await header(page, /Localisation/)
        .getByRole('button')
        .first()
        .click()
      await expect(page).toHaveURL(/[?&]sort=postalCode(&|$)/)
      await expect(header(page, /Localisation/)).toHaveAttribute(
        'aria-sort',
        'ascending'
      )
      await expect
        .poll(async () => {
          const codes = (await postalCodes(page)).filter((code) => code !== '-')
          return (
            codes.length > 1 &&
            codes.every((c, i) => i === 0 || codes[i - 1] <= c)
          )
        })
        .toBe(true)

      await header(page, /Créé le/)
        .getByRole('button')
        .first()
        .click({ modifiers: ['Shift'] })
      await expect(page).toHaveURL(/[?&]sort=postalCode(,|%2C)createdAt(&|$)/)
      // Only the primary key carries a direction for assistive technologies.
      await expect(header(page, /Localisation/)).toHaveAttribute(
        'aria-sort',
        'ascending'
      )
      await expect(header(page, /Créé le/)).not.toHaveAttribute(
        'aria-sort',
        /ascending|descending/
      )
    })

    await test.step('search: a new entry in the history', async () => {
      await page.getByRole('searchbox', { name: 'Rechercher' }).fill('leny')
      await expect(page).toHaveURL(/[?&]q=leny(&|$)/)
      await expect(results(page)).not.toHaveText(total)
      // Settled: the new count is shown and the previous rows, dimmed meanwhile, are gone.
      await expect(results(page)).toHaveText(/^\d+ résultats?$/)
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
      await expectNoBlockingA11yViolations(page, { screen: 'users list' })
    })

    await test.step('the copied link opens the same screen', async () => {
      const link = page.url()
      const shown = await emails(page)
      const other = await context.newPage()
      try {
        await openList(other, link)
        // Not the first row: the table shows a loading row while the page loads.
        await expect(results(other)).toHaveText(
          await results(page).innerText(),
          { timeout: 30_000 }
        )
        expect(await emails(other)).toEqual(shown)
        await expect(
          other.getByRole('searchbox', { name: 'Rechercher' })
        ).toHaveValue('leny')
        await expect(header(other, /Localisation/)).toHaveAttribute(
          'aria-sort',
          'ascending'
        )
      } finally {
        await other.close()
      }
    })

    await test.step('Back restores the screen before the search', async () => {
      await page.goBack()
      await expect(page).not.toHaveURL(/q=leny/)
      await expect(page).toHaveURL(/[?&]sort=postalCode(,|%2C)createdAt(&|$)/)
      await expect(
        page.getByRole('searchbox', { name: 'Rechercher' })
      ).toHaveValue('')
      await expect(results(page)).toHaveText(total)
    })

    await test.step('no result: the headers, funnels and sort buttons stay', async () => {
      await page.getByRole('searchbox', { name: 'Rechercher' }).fill('zzqxwv')
      await expect(results(page)).toHaveText('0 résultat')
      await expect(
        table(page).getByRole('cell', {
          name: 'Aucun résultat ne correspond à ces critères.',
        })
      ).toBeVisible()
      await expect(header(page, /Localisation/)).toBeVisible()
      await expect(
        page.getByText('Maj + clic sur un en-tête ajoute un tri secondaire.')
      ).toBeVisible()
    })
  })

  test('save a view from a shortcut, find it again after a reload', async ({
    page,
  }) => {
    const name = `Sans 2FA e2e ${Date.now()}`
    const views = page.getByRole('group', { name: 'Vues' })
    await openList(page)
    await settled(page)
    await expect(
      views.getByRole('button', { name: 'Tous les utilisateurs' })
    ).toHaveAttribute('aria-pressed', 'true')

    await test.step('a shortcut modifies the built-in view', async () => {
      const shortcut = page.getByRole('button', { name: 'Sans 2FA' })
      await shortcut.click()
      await expect(shortcut).toHaveAttribute('aria-pressed', 'true')
      await expect(page).toHaveURL(/[?&]f=totpEnabled\.in\.false(&|$)/)
      await expect(page.getByText('Vue modifiée ·')).toBeVisible()
      // A built-in view cannot be overwritten: only « save as a new view ».
      await expect(
        page.getByRole('button', { name: 'Enregistrer', exact: true })
      ).toHaveCount(0)
    })

    await test.step('save it under a name', async () => {
      await page
        .getByRole('button', { name: 'Enregistrer comme nouvelle vue' })
        .click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('textbox', { name: 'Nom de la vue' }).fill(name)
      await expect(
        dialog.getByRole('combobox', { name: 'Où l’enregistrer' })
      ).toHaveValue('private')
      // The dialog only: behind its backdrop, axe judges the dimmed table's colours.
      await expectNoBlockingA11yViolations(page, {
        screen: 'save view',
        include: ['[data-scope="dialog"][data-part="content"]'],
      })
      await dialog
        .getByRole('button', { name: 'Enregistrer', exact: true })
        .click()
      await expect(dialog).toBeHidden()
      await expect(
        views.getByRole('button', { name, exact: true })
      ).toHaveAttribute('aria-pressed', 'true')
      // Saved on the server for oneself by default: its id is the server's.
      await expect(page).toHaveURL(/[?&]view=[0-9a-f-]{36}(&|$)/)
      await expect(page.getByText('Vue modifiée ·')).toHaveCount(0)
    })

    await test.step('after a reload the view is still there, and lit', async () => {
      await page.reload()
      await settled(page)
      await expect(
        views.getByRole('button', { name, exact: true })
      ).toHaveAttribute('aria-pressed', 'true')
      await expect(page).toHaveURL(/[?&]f=totpEnabled\.in\.false(&|$)/)
    })

    await test.step('another view, then back to it', async () => {
      await views.getByRole('button', { name: 'Tous les utilisateurs' }).click()
      await expect(page).not.toHaveURL(/totpEnabled/)
      await views.getByRole('button', { name, exact: true }).click()
      await expect(page).toHaveURL(/[?&]f=totpEnabled\.in\.false(&|$)/)
      await expect(
        views.getByRole('button', { name, exact: true })
      ).toHaveAttribute('aria-pressed', 'true')
    })

    await test.step('delete it', async () => {
      await page
        .getByRole('button', { name: `Actions de la vue « ${name} »` })
        .click()
      await page.getByRole('menuitem', { name: 'Supprimer' }).click()
      const confirm = page.getByRole('alertdialog')
      await confirm.getByRole('button', { name: 'Supprimer' }).click()
      await expect(
        views.getByRole('button', { name, exact: true })
      ).toHaveCount(0)
      await expect(page).not.toHaveURL(/[?&]view=/)
    })
  })

  test('select across pages, open the bulk action and cancel', async ({
    page,
  }) => {
    await openList(page)
    await settled(page)
    await page
      .getByRole('combobox', { name: 'Lignes par page' })
      .selectOption('10')
    await expect(rows(page)).toHaveCount(10, { timeout: 15_000 })
    const checkbox = (index: number) =>
      rows(page)
        .nth(index)
        .getByRole('checkbox', { name: /^Sélectionner / })
    /** Ticks a row as a pointer does: on the box drawn over the hidden input. */
    const tick = async (index: number) => {
      await rows(page)
        .nth(index)
        .locator('[data-scope="checkbox"][data-part="control"]')
        .click()
      await expect(checkbox(index)).toBeChecked()
    }
    const bar = page.getByText(
      /^\d+ sélectionnés?(, dont \d+ hors de cette page)?$/
    )
    // Chakra's action bar is a non-modal popover: its content has the dialog role.
    const actionBar = page.getByRole('dialog').filter({ has: bar })

    await test.step('two rows on page 1', async () => {
      await tick(0)
      await tick(1)
      await expect(bar).toHaveText('2 sélectionnés')
    })

    await test.step('one row on page 2: the bar counts the rows off the page', async () => {
      await page.getByRole('button', { name: 'Page suivante' }).click()
      await expect(page).toHaveURL(/[?&]page=2(&|$)/)
      await settled(page)
      await tick(0)
      await expect(bar).toHaveText('3 sélectionnés, dont 2 hors de cette page')
    })

    await test.step('back on page 1, its rows are still checked', async () => {
      await page.getByRole('button', { name: 'Page précédente' }).click()
      await expect(page).not.toHaveURL(/[?&]page=/)
      await settled(page)
      await expect(checkbox(0)).toBeChecked()
      await expect(checkbox(1)).toBeChecked()
      await expect(bar).toHaveText('3 sélectionnés, dont 1 hors de cette page')
    })

    await test.step('« Désactiver » asks first, with the count; cancelling changes nothing', async () => {
      await actionBar
        .getByRole('button', { name: 'Désactiver', exact: true })
        .click()
      const confirm = page.getByRole('alertdialog')
      await expect(
        confirm.getByRole('heading', { name: 'Désactiver 3 comptes ?' })
      ).toBeVisible()
      await expect(
        confirm.getByRole('button', { name: 'Désactiver les 3 comptes' })
      ).toBeVisible()
      await confirm.getByRole('button', { name: 'Annuler' }).click()
      await expect(confirm).toBeHidden()
      await expect(bar).toHaveText('3 sélectionnés, dont 1 hors de cette page')
    })

    await test.step('a filter change drops the selection', async () => {
      await page.getByRole('button', { name: 'Sans 2FA' }).click()
      await expect(page).toHaveURL(/[?&]f=totpEnabled\.in\.false(&|$)/)
      await expect(bar).toHaveCount(0)
    })
  })

  test('group by « Compte »: a header per value, with the list total', async ({
    page,
  }) => {
    await openList(page)
    await settled(page)
    const groupHeaders = table(page).locator('tbody tr[data-group-header]')

    await test.step('choose « Groupé par Compte »', async () => {
      await page
        .getByRole('combobox', { name: 'Grouper par' })
        .selectOption({ label: 'Groupé par Compte' })
      await expect(page).toHaveURL(/[?&]group=enabled(&|$)/)
      await settled(page)
      await expect(groupHeaders.first()).toHaveText(
        /^(Actif|Désactivé) · \d+ \(\d+ sur cette page\)$/,
        { timeout: 15_000 }
      )
      await expect(
        page.getByText(/^Groupé par « Compte » : un groupe peut se poursuivre/)
      ).toBeVisible()
    })

    await test.step('a header total is the tile count of its value', async () => {
      const first = await groupHeaders.first().innerText()
      const [, label, total] = /^(\S+) · (\d+)/.exec(first) ?? []
      const tile = page.getByRole('button', {
        name: label === 'Actif' ? /^Actifs/ : /^Désactivés/,
      })
      await expect(tile).toHaveText(/\d/, { timeout: 15_000 })
      expect((await tile.innerText()).replace(/\D/g, '')).toBe(total)
      // The page count never exceeds the total: a group cut by the page says so.
      const onPage = Number(/\((\d+) sur cette page\)/.exec(first)?.[1])
      expect(onPage).toBeLessThanOrEqual(Number(total))
    })

    await test.step('the cross removes the grouping', async () => {
      await page
        .getByRole('button', { name: 'Ne plus grouper par « Compte »' })
        .click()
      await expect(page).not.toHaveURL(/[?&]group=/)
      await expect(groupHeaders).toHaveCount(0)
    })
  })

  test('open the side preview with Enter, close it with Escape', async ({
    page,
  }) => {
    await openList(page)
    await settled(page)
    const nameButton = rows(page).first().locator('td:nth-child(3) button')
    const email = (
      await rows(page).first().locator('td:nth-child(3) p').innerText()
    ).trim()
    const preview = page.getByRole('complementary', { name: /^Aperçu de / })

    await test.step('Enter on the row name opens the preview, focus on its title', async () => {
      await nameButton.focus()
      await page.keyboard.press('Enter')
      await expect(preview).toBeVisible()
      await expect(page).toHaveURL(/[?&]peek=/)
      await expect(nameButton).toHaveAttribute('aria-expanded', 'true')
      await expect(preview.getByRole('heading', { level: 2 })).toBeFocused()
      await expect(preview.getByText(email, { exact: true })).toBeVisible()
      await expect(
        preview.getByText('CGU acceptées le', { exact: true })
      ).toBeVisible()
      await expect(
        preview.getByRole('link', { name: 'Modifier' })
      ).toBeVisible()
      await expectNoBlockingA11yViolations(page, { screen: 'users peek' })
    })

    await test.step('Escape closes it and gives focus back to the row', async () => {
      await page.keyboard.press('Escape')
      await expect(preview).toBeHidden()
      await expect(page).not.toHaveURL(/[?&]peek=/)
      await expect(nameButton).toBeFocused()
      await expect(nameButton).toHaveAttribute('aria-expanded', 'false')
    })
  })

  test('export the list as CSV', async ({ page }) => {
    await test.step('a link with a criterion the list ignores is not exported', async () => {
      await openList(page, '/admin/users?f=nodot')
      await settled(page)
      await page.getByRole('button', { name: 'Exporter en CSV' }).click()
      await expect(
        page.getByText(/^Export impossible : 1 critère/)
      ).toBeVisible()
    })

    await test.step('the filtered list downloads as a CSV', async () => {
      await openList(page, '/admin/users?f=enabled.in.true')
      await settled(page)
      const downloading = page.waitForEvent('download', { timeout: 60_000 })
      await page.getByRole('button', { name: 'Exporter en CSV' }).click()
      const download = await downloading
      expect(download.suggestedFilename()).toMatch(/^admin-user-.*\.csv$/)
      const content = readFileSync(await download.path(), 'utf8')
      expect(content.startsWith('\uFEFFid;')).toBe(true)
      await expect(
        page.getByText(/^\d[\d\s\u202f]* lignes? exportées?\.$/)
      ).toBeVisible()
    })
  })

  test('filter by « Communauté est Gétigné Collectif »: the list has the count it showed', async ({
    page,
  }) => {
    await openList(page)
    await settled(page)
    await expect(
      header(page, /Communautés/)
        .getByRole('button')
        .first()
    ).toBeVisible()

    await page.getByRole('button', { name: 'Filtre', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog
      .getByRole('button', { name: 'Communauté', exact: true })
      .click()
    // Communities are many: searched by name, accents ignored, each with its count.
    await dialog
      .getByRole('searchbox', { name: 'Rechercher une valeur' })
      .fill('getigne collectif')
    const value = dialog
      .locator('label')
      .filter({ hasText: /^Gétigné Collectif/ })
    await expect(value).toHaveText(/^Gétigné Collectif\s*\d+$/, {
      timeout: 15_000,
    })
    await expect(dialog.getByText('Sans communauté')).toBeVisible()
    await expectNoBlockingA11yViolations(page, {
      screen: 'community filter popover',
    })
    if (SCREENSHOTS)
      await page.screenshot({
        path: `${SCREENSHOTS}/admin-users-community-filter.png`,
      })
    const facetCount = (await value.innerText()).replace(/\D/g, '')
    await value.click()
    await dialog.getByRole('button', { name: 'Appliquer' }).click()

    await expect(page).toHaveURL(/[?&]f=community\.in\.getigne-collectif(&|$)/)
    await expect(
      page.getByRole('button', {
        name: 'Modifier le filtre « Communauté est Gétigné Collectif »',
      })
    ).toBeVisible({ timeout: 15_000 })
    await expect(results(page)).toHaveText(
      new RegExp(`^${facetCount} résultats?$`),
      { timeout: 15_000 }
    )

    // The column sorts by each user's first community.
    await header(page, /Communautés/)
      .getByRole('button')
      .first()
      .click()
    await expect(page).toHaveURL(/[?&]sort=firstCommunityName(&|$)/)
    await expect(header(page, /Communautés/)).toHaveAttribute(
      'aria-sort',
      'ascending'
    )
  })

  test('group by « Communauté »: a user in two communities is in both groups', async ({
    page,
  }) => {
    await openList(page)
    await settled(page)
    const groupHeaders = table(page).locator('tbody tr[data-group-header]')
    await page
      .getByRole('combobox', { name: 'Lignes par page' })
      .selectOption('100')

    await test.step('choose « Groupé par Communauté »: people and memberships', async () => {
      await page
        .getByRole('combobox', { name: 'Grouper par' })
        .selectOption({ label: 'Groupé par Communauté' })
      await expect(page).toHaveURL(/[?&]group=community(&|$)/)
      await expect(results(page)).toHaveText(GROUPED_RESULTS, {
        timeout: 30_000,
      })
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
      const [, people, memberships] =
        GROUPED_RESULTS.exec(await results(page).innerText()) ?? []
      expect(Number(memberships)).toBeGreaterThanOrEqual(Number(people))
      await expect(groupHeaders.first()).toHaveText(
        /^.+ · \d+ (membres?|personnes?)( \(\d+ sur cette page\))?$/,
        { timeout: 15_000 }
      )
    })

    // The e-mails of the page in display order; a user repeated is in two groups.
    const shown = await emails(page)
    const repeated = shown.find(
      (email, index) => shown.indexOf(email) !== index
    )
    test.skip(
      !repeated,
      'No user of the first 100 memberships belongs to two communities in this database.'
    )
    const rowsOf = rows(page).filter({
      has: page.getByText(repeated!, { exact: true }),
    })

    await test.step('the same user heads two rows, under two group headers', async () => {
      await expect(rowsOf).toHaveCount(
        shown.filter((email) => email === repeated).length
      )
      expect(await rowsOf.count()).toBeGreaterThanOrEqual(2)
      if (SCREENSHOTS)
        await page.screenshot({
          path: `${SCREENSHOTS}/admin-users-grouped-by-community.png`,
          fullPage: false,
        })
    })

    await test.step('checking one of its rows checks the other, the bar counts one user', async () => {
      await rowsOf
        .first()
        .locator('[data-scope="checkbox"][data-part="control"]')
        .click()
      await expect(
        rowsOf.nth(1).getByRole('checkbox', { name: /^Sélectionner / })
      ).toBeChecked()
      await expect(page.getByText(/^1 sélectionné$/)).toBeVisible()
    })

    await test.step('its preview lists its communities', async () => {
      await rowsOf.nth(1).locator('td:nth-child(3) button').click()
      const preview = page.getByRole('complementary', { name: /^Aperçu de / })
      await expect(preview).toBeVisible()
      await expect(
        preview.getByText('Communautés', { exact: true })
      ).toBeVisible()
      await expect(preview.getByText('membre validé·e').first()).toBeVisible({
        timeout: 15_000,
      })
    })
  })
})
