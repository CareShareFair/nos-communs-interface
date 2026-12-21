import { expect, type Page, test } from '@playwright/test'

/**
 * Team views and « Aujourd'hui » (admin redesign lot 6). Leny, the shared session, is a platform
 * admin. Recette: ADM-085 (save a view for the team and watch it in « Aujourd'hui »).
 */

const results = (page: Page) => page.locator('p[aria-live="polite"]')

const settled = async (page: Page) => {
  await expect(results(page)).toHaveText(/^\d+ résultats?$/, {
    timeout: 30_000,
  })
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
}

test.describe('Admin team views and « Aujourd’hui »', () => {
  test.describe.configure({ timeout: 120_000 })
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 })

  test('save a view for the team, watch it, open it from « Aujourd’hui »', async ({
    page,
  }) => {
    const stamp = Date.now()
    const name = `Actifs sans 2FA équipe e2e ${stamp}`
    const views = page.getByRole('group', { name: 'Vues' })

    // Not a built-in view, nor one an earlier run left: « Vue modifiée » offers to save it.
    await page.goto(
      `/admin/users?q=e2e-${stamp}&f=enabled.in.true&f=totpEnabled.in.false`
    )
    await expect(
      page.getByRole('heading', { name: 'Gestion des utilisateurs' })
    ).toBeVisible({ timeout: 30_000 })
    await settled(page)

    await test.step('« Enregistrer pour l’équipe »', async () => {
      await page
        .getByRole('button', { name: 'Enregistrer pour l’équipe' })
        .click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('textbox', { name: 'Nom de la vue' }).fill(name)
      await expect(
        dialog.getByRole('combobox', { name: 'Où l’enregistrer' })
      ).toHaveValue('team')
      await dialog
        .getByRole('button', { name: 'Enregistrer', exact: true })
        .click()
      await expect(dialog).toBeHidden()
      const tab = views.getByRole('button', { name: new RegExp(`^${name}`) })
      await expect(tab).toHaveAttribute('aria-pressed', 'true')
      await expect(tab.getByLabel('Vue d’équipe')).toBeVisible()
      await expect(page).toHaveURL(/[?&]view=[0-9a-f-]{36}(&|$)/)
    })

    await test.step('watch it in « Aujourd’hui » from 0', async () => {
      await page
        .getByRole('button', { name: `Actions de la vue « ${name} »` })
        .click()
      await page
        .getByRole('menuitem', { name: 'Suivre dans « Aujourd’hui »' })
        .click()
      const dialog = page.getByRole('dialog')
      await dialog
        .getByRole('textbox', { name: 'Alerter à partir de' })
        .fill('0')
      await dialog.getByRole('button', { name: 'Suivre', exact: true }).click()
      await expect(dialog).toBeHidden()
    })

    await test.step('« Aujourd’hui » shows the default signals and the view', async () => {
      await page.goto('/admin')
      await expect(
        page.getByRole('heading', { name: 'Aujourd’hui' })
      ).toBeVisible({ timeout: 30_000 })
      await expect(
        page.getByRole('link', {
          name: 'Ouvrir la liste « Retours en retard »',
        })
      ).toBeVisible({ timeout: 30_000 })
      const tile = page.getByRole('link', {
        name: `Ouvrir la liste « ${name} »`,
      })
      await expect(tile).toBeVisible()
      // Threshold 0: always an alert.
      await expect(tile).toContainText('À traiter')
      await tile.click()
      await expect(page).toHaveURL(/\/admin\/users\?/)
      await expect(page).toHaveURL(/[?&]f=totpEnabled\.in\.false(&|$)/)
      await settled(page)
      await expect(
        views.getByRole('button', { name: new RegExp(`^${name}`) })
      ).toHaveAttribute('aria-pressed', 'true')
    })

    await test.step('delete it for the whole team', async () => {
      await page
        .getByRole('button', { name: `Actions de la vue « ${name} »` })
        .click()
      await page.getByRole('menuitem', { name: 'Supprimer' }).click()
      const confirm = page.getByRole('alertdialog')
      await expect(confirm).toContainText('pour toute l’équipe')
      await confirm.getByRole('button', { name: 'Supprimer' }).click()
      await expect(
        views.getByRole('button', { name: new RegExp(`^${name}`) })
      ).toHaveCount(0)
    })
  })
})
