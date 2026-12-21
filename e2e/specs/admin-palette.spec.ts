import { expect, type Page, test } from '@playwright/test'

import { expectNoBlockingA11yViolations } from '../support/axe'

/**
 * The admin command palette and keyboard shortcuts (admin redesign, lot 2). Leny, the shared
 * session, is a platform admin. Recette: ADM-014 (double-Shift letters), ADM-029 (Ctrl+K and
 * the palette), ADM-030 (shortcuts help), ADM-031 (list shortcuts on the users list), ADM-034 (record search),
 * ADM-046 (a network found opens in the networks list's preview).
 */

const SCREENSHOTS = process.env.E2E_SCREENSHOT_DIR

const palette = (page: Page) =>
  page.getByRole('dialog', { name: 'Palette de commandes' })
const paletteInput = (page: Page) => palette(page).getByRole('combobox')

/** The admin home, settled: the double-Shift needs the page to have focus outside a field. */
const openAdmin = async (page: Page, path = '/admin') => {
  await page.goto(path)
  await expect(page.getByRole('main')).toBeVisible({ timeout: 30_000 })
  await page.locator('body').click({ position: { x: 5, y: 5 } })
}

const doubleShift = async (page: Page) => {
  await page.keyboard.press('Shift')
  await page.keyboard.press('Shift')
}

test.describe('Admin command palette', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('Ctrl+K opens the palette; « comm » then Enter goes to the communities', async ({
    page,
  }) => {
    await openAdmin(page)
    await page.keyboard.press('Control+k')
    await expect(palette(page)).toBeVisible()
    await expect(paletteInput(page)).toBeFocused()
    await expect(
      palette(page).getByRole('option', { name: /Utilisateurs/ })
    ).toBeVisible()
    await expectNoBlockingA11yViolations(page, {
      screen: 'command palette',
      include: ['[role="dialog"]'],
    })
    if (SCREENSHOTS)
      await page.screenshot({ path: `${SCREENSHOTS}/palette-open.png` })

    await page.keyboard.type('comm')
    await expect(palette(page).getByRole('option').first()).toContainText(
      'Communautés'
    )
    await page.keyboard.press('Enter')
    await expect(palette(page)).toBeHidden()
    await expect(page).toHaveURL(/\/admin\/communities(\?|$)/)
  })

  test('double-Shift then u goes to the users', async ({ page }) => {
    await openAdmin(page)
    await doubleShift(page)
    await expect(palette(page)).toBeVisible()
    await expect(
      palette(page).getByText('Tapez une lettre pour naviguer · 3 s')
    ).toBeVisible()
    if (SCREENSHOTS)
      await page.screenshot({ path: `${SCREENSHOTS}/palette-letters.png` })
    await page.keyboard.press('u')
    await expect(palette(page)).toBeHidden()
    await expect(page).toHaveURL(/\/admin\/users(\?|$)/)
  })

  test('double-Shift then x types x in the search field', async ({ page }) => {
    await openAdmin(page)
    await doubleShift(page)
    await expect(paletteInput(page)).toBeFocused()
    await page.keyboard.press('x')
    await expect(paletteInput(page)).toHaveValue('x')
    await expect(
      palette(page).getByText('Tapez une lettre pour naviguer · 3 s')
    ).toBeHidden()
    // Out of the letter window, letters type.
    await page.keyboard.press('u')
    await expect(paletteInput(page)).toHaveValue('xu')
    await expect(page).toHaveURL(/\/admin$/)
  })

  test('finds a user by name and opens it in the preview of the users list', async ({
    page,
  }) => {
    await openAdmin(page)
    await page.keyboard.press('Control+k')
    await page.keyboard.type('leny')
    const record = palette(page).getByRole('option', {
      name: /leny@communo\.app/,
    })
    await expect(record).toBeVisible({ timeout: 15_000 })
    await expect(
      palette(page).getByText('Fiches', { exact: true })
    ).toBeVisible()
    if (SCREENSHOTS)
      await page.screenshot({ path: `${SCREENSHOTS}/palette-records.png` })
    await record.click()
    await expect(page).toHaveURL(/\/admin\/users\?peek=/)
    await expect(
      page.getByRole('complementary', { name: /^Aperçu de / })
    ).toBeVisible({ timeout: 30_000 })
  })

  test('finds a network by name and opens it in the preview of the networks list', async ({
    page,
  }) => {
    await openAdmin(page)
    await page.keyboard.press('Control+k')
    await page.keyboard.type('nantes')
    const record = palette(page).getByRole('option', {
      name: /Nantes Métropole.*Réseau/,
    })
    await expect(record.first()).toBeVisible({ timeout: 15_000 })
    await record.first().click()
    await expect(page).toHaveURL(/\/admin\/networks\?.*peek=/)
    await expect(
      page.getByRole('complementary', { name: 'Aperçu de Nantes Métropole' })
    ).toBeVisible({ timeout: 30_000 })
  })

  test('« ? » shows the shortcuts help', async ({ page }) => {
    await openAdmin(page)
    await page.keyboard.press('?')
    const help = page.getByRole('dialog', { name: 'Raccourcis clavier' })
    await expect(help).toBeVisible()
    await expect(help.getByText('Ouvrir la palette de commandes')).toBeVisible()
    await expect(help.getByText('Communautés')).toBeVisible()
    await expectNoBlockingA11yViolations(page, {
      screen: 'shortcuts help',
      include: ['[role="dialog"]'],
    })
    if (SCREENSHOTS)
      await page.screenshot({ path: `${SCREENSHOTS}/shortcuts-help.png` })
    await page.keyboard.press('Escape')
    await expect(help).toBeHidden()
  })
})

test.describe('Users list keyboard', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('j j x selects the second row, Enter opens its preview, Escape closes it', async ({
    page,
  }) => {
    await page.goto('/admin/users')
    const results = page.locator('p[aria-live="polite"]')
    await expect(results).toHaveText(/^\d+ résultats?$/, { timeout: 30_000 })
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
    await page.locator('body').click({ position: { x: 5, y: 5 } })

    const rows = page.getByRole('table').locator('tbody tr')
    const secondName = rows.nth(1).locator('td:nth-child(3) button')

    await page.keyboard.press('j')
    await page.keyboard.press('j')
    await expect(secondName).toBeFocused()

    await page.keyboard.press('x')
    await expect(page.getByText('1 sélectionné', { exact: true })).toBeVisible()
    await expect(rows.nth(1).getByRole('checkbox')).toBeChecked()

    // The selection is in the palette, behind a confirmation.
    await page.keyboard.press('Control+k')
    await expect(
      palette(page).getByRole('option', { name: /Désactiver 1 utilisateur/ })
    ).toBeVisible()
    if (SCREENSHOTS)
      await page.screenshot({ path: `${SCREENSHOTS}/palette-list.png` })
    await page.keyboard.press('Escape')
    await expect(palette(page)).toBeHidden()
    await expect(secondName).toBeFocused()

    const preview = page.getByRole('complementary', { name: /^Aperçu de / })
    await page.keyboard.press('Enter')
    await expect(preview).toBeVisible()
    await expect(page).toHaveURL(/[?&]peek=/)
    await page.keyboard.press('Escape')
    await expect(preview).toBeHidden()
    await expect(page).not.toHaveURL(/[?&]peek=/)
    await expect(secondName).toBeFocused()

    // A second Escape clears the selection.
    await page.keyboard.press('Escape')
    await expect(page.getByText('1 sélectionné', { exact: true })).toBeHidden()
  })

  test('list keys are ignored in the search field; / focuses it, f opens « + Filtre »', async ({
    page,
  }) => {
    await page.goto('/admin/users')
    await expect(page.locator('p[aria-live="polite"]')).toHaveText(
      /^\d+ résultats?$/,
      { timeout: 30_000 }
    )
    await page.locator('body').click({ position: { x: 5, y: 5 } })

    await page.keyboard.press('/')
    const search = page.getByRole('searchbox', { name: 'Rechercher' })
    await expect(search).toBeFocused()
    await page.keyboard.type('jx')
    await expect(search).toHaveValue('jx')
    await expect(page.getByText(/^\d+ sélectionnés?$/)).toHaveCount(0)

    await search.fill('')
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('f')
    await expect(page.getByRole('dialog')).toBeVisible()
  })
})
