import { expect, test } from '@playwright/test'

/**
 * Conditions tab — "Partage par communautés" panel.
 *
 * The fixture material belongs to Maison des Associations de Nantes, a circle
 * that sits in TWO networks (Le Cadran, which also contains a self-parented
 * community, and RNMA), which exercises the multi-network, hierarchy and
 * pagination paths at once.
 */
const EDIT_URL =
  '/c/maison-des-associations-de-nantes/materials/barnum-3x3m/edit/conditions'

/** Belongs to Le Cadran and is self-parented in the fixtures. */
const SELF_PARENTED_COMMUNITY = "L'offensive Nantes"

const setContext = (iri: string, name: string) => `
  window.localStorage.setItem('contextIri', '${iri}');
  window.localStorage.setItem('contextName', '${name}');
`

test.describe('community sharing panel', () => {
  // Network context VEGA: the fixtures make this user an owner of VEGA and a
  // plain member of the material's owner circle, so this is the context that
  // grants material edition without touching fixture permissions.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(setContext('/networks/vega', 'VEGA'))
  })

  test('lists every network of the scope, paginates by root and searches server-side', async ({
    page,
  }) => {
    await page.goto(EDIT_URL)

    await expect(page.getByText(/sur \d+ possibles?/)).toBeVisible({
      timeout: 30000,
    })

    // One chip per network, with server totals.
    await expect(
      page.getByRole('button', { name: /Le Cadran \(\d+\)/ })
    ).toBeVisible()
    await expect(
      page.getByRole('button', {
        name: /Réseau National des Maisons des Associations \(\d+\)/,
      })
    ).toBeVisible()
    await expect(page.getByText(/\d+ \/ \d+ activées/).first()).toBeVisible()

    // Root pagination: loading a page adds rows.
    const pager = page.getByRole('button', { name: /Afficher plus/ }).first()
    await expect(pager).toBeVisible()
    const rowSwitches = page.getByRole('checkbox', { name: /^Partager avec / })
    const before = await rowSwitches.count()
    expect(before).toBeGreaterThan(0)
    await pager.click()
    await expect
      .poll(async () => rowSwitches.count(), { timeout: 15000 })
      .toBeGreaterThan(before)

    // Server-side search reaches communities beyond the loaded pages,
    // including the self-parented one that used to be dropped from the tree.
    await page.getByPlaceholder('Rechercher une communauté…').fill('offensive')
    await expect(page.getByText('Résultats', { exact: true })).toBeVisible({
      timeout: 15000,
    })
    await expect(page.getByText(SELF_PARENTED_COMMUNITY).first()).toBeVisible()

    await page.getByPlaceholder('Rechercher une communauté…').fill('zzzzzz')
    await expect(page.getByText(/Aucun résultat pour/)).toBeVisible({
      timeout: 15000,
    })
  })

  test('keeps read-only networks non-editable in the flat views', async ({
    page,
  }) => {
    // In this context the owner's networks are inherited, so sharing is
    // read-only. Search results and the "Activées" view have no section to
    // inherit that state from and must resolve it themselves.
    await page.goto(EDIT_URL)

    await expect(page.getByText(/sur \d+ possibles?/)).toBeVisible({
      timeout: 30000,
    })
    await expect(page.getByText('Lecture seule').first()).toBeVisible()

    await page.getByPlaceholder('Rechercher une communauté…').fill('offensive')
    const searchSwitch = page.getByRole('checkbox', {
      name: `Partager avec ${SELF_PARENTED_COMMUNITY}`,
    })
    await expect(searchSwitch).toBeVisible({ timeout: 15000 })
    await expect(searchSwitch).toBeDisabled()

    await page.getByPlaceholder('Rechercher une communauté…').clear()
    await expect(
      page.getByRole('button', { name: /Toutes \(\d+\)/ })
    ).toBeVisible({ timeout: 15000 })
    await page.getByRole('button', { name: /Activées \(\d+\)/ }).click()

    const enabledSwitches = page.getByRole('checkbox', {
      name: /^Partager avec /,
    })
    await expect
      .poll(async () => enabledSwitches.count(), { timeout: 15000 })
      .toBeGreaterThan(0)

    const total = await enabledSwitches.count()
    for (let index = 0; index < total; index++) {
      await expect(enabledSwitches.nth(index)).toBeDisabled()
    }
  })
})
