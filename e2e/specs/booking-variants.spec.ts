import { existsSync } from 'node:fs'

import type { Browser, BrowserContext, Page } from '@playwright/test'

import { config } from '../config'
import { testData } from '../fixtures/test-data'
import { LoginPage } from '../pages/LoginPage'
import { expect, test } from '../support/test'

/**
 * Variant lines journey (COM-247) on the "T-shirt Communo" fixture: two axes
 * (Couleur, Taille), 8 instances over Jaune·M ×4, Rouge·L ×2, Rouge·M ×2.
 *
 *  1. borrower composes 3 Jaune·M + 2 Rouge·L + 1 Rouge·M for 3 days, sends;
 *  2. a one-day owner unavailability seeds a shortfall on Rouge·L (2 asked,
 *     only 1 free that day);
 *  3. owner sees the conflict, cannot accept, proposes an adjustment;
 *  4. borrower reads the counter-proposal and accepts it.
 *
 * Marion (plain member of the owner circle) is the borrower, in her own browser
 * context; Leny (admin of the circle, default storageState) is the owner, so
 * owner-only and borrower-only UI are never mixed on the same session.
 */

const tshirt = testData.materials.tshirt

// Next-month days: the period is [10, 12], the unavailability hits the 11th.
const PERIOD_DAYS = ['10', '11', '12'] as const
const UNAVAILABLE_DAY = 11

const MARION_STATE = 'e2e/.auth/marion.json'

/** Browser context signed in as Marion; the session is cached on disk. */
async function marionContext(browser: Browser): Promise<BrowserContext> {
  const options = {
    baseURL: config.baseURL,
    ignoreHTTPSErrors: true,
  }
  if (existsSync(MARION_STATE)) {
    return browser.newContext({ ...options, storageState: MARION_STATE })
  }
  const context = await browser.newContext({
    ...options,
    storageState: undefined,
  })
  const page = await context.newPage()
  await new LoginPage(page).loginAs(testData.users.marion)
  await context.storageState({ path: MARION_STATE })
  await page.close()
  return context
}

/** Path of the booking page, captured from the material sheet after step 1. */
let bookingPath = ''

async function openComposer(page: Page): Promise<void> {
  await page.goto(`/pooling/${tshirt.slug}`, { waitUntil: 'domcontentloaded' })
  const cta = page.getByRole('button', { name: /Emprunter|Réserver/i }).first()
  // Generous timeout: the Next dev server compiles the route on first hit.
  await expect(cta).toBeVisible({ timeout: 90_000 })
  await cta.click()
  await expect(page.getByText('Vérifiez la dispo')).toBeVisible({
    timeout: 20_000,
  })
  await expect(
    page.getByRole('heading', { name: 'Faites votre sélection' })
  ).toBeVisible({ timeout: 20_000 })
}

/** Click a day cell of the next month (always in the future). */
async function pickNextMonthDay(page: Page, day: string): Promise<void> {
  await page.getByText(day, { exact: true }).nth(1).click()
}

/**
 * Pick a grid cell for `qty` units: the first click on the cell's quantity
 * field (a spin button labelled "<label> : <qty> sur <cap> disponibles") sets
 * 1, each following click on its "+" stepper adds one.
 */
async function pickVariant(
  page: Page,
  label: string,
  qty: number
): Promise<void> {
  const cell = page.getByRole('spinbutton', {
    name: new RegExp(`^${label} : `),
  })
  await cell.click()
  await expect(cell).toHaveValue('1')
  const plus = page.getByRole('button', { name: `Ajouter un ${label}` })
  for (let i = 1; i < qty; i++) await plus.click()
  await expect(cell).toHaveValue(String(qty))
}

/** Create a one-day, whole-material owner unavailability through the API. */
async function seedOwnerUnavailability(page: Page): Promise<void> {
  const accessToken = await page.evaluate(() => {
    const key = Object.keys(window.localStorage).find((k) =>
      k.startsWith('oidc.user:')
    )
    return key
      ? (JSON.parse(window.localStorage.getItem(key) ?? '{}').access_token as
          string | undefined)
      : undefined
  })
  expect(accessToken, 'an OIDC session is stored').toBeTruthy()

  const now = new Date()
  const day = new Date(now.getFullYear(), now.getMonth() + 1, UNAVAILABLE_DAY)
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`

  const response = await page.request.post(`${config.apiURL}/graphql`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      query: `mutation ($materialId: String, $startDate: String, $endDate: String) {
        unavailableMaterialBooking(input: { materialId: $materialId, startDate: $startDate, endDate: $endDate }) {
          materialBooking { id }
        }
      }`,
      variables: {
        materialId: `/materials/${tshirt.slug}`,
        startDate: date,
        endDate: date,
      },
    },
  })
  const body = await response.json()
  expect(body.errors, JSON.stringify(body.errors)).toBeUndefined()
  expect(body.data.unavailableMaterialBooking.materialBooking.id).toBeTruthy()
}

test.describe('Variant lines booking (T-shirt Communo)', () => {
  // Serial: each step builds on the booking created by the previous one.
  test.describe.configure({ mode: 'serial', timeout: 120_000 })

  test('borrower requests several variants in one booking', async ({
    browser,
  }) => {
    const context = await marionContext(browser)
    const page = await context.newPage()
    await openComposer(page)

    await pickVariant(page, 'Jaune · M', 3)
    await pickVariant(page, 'Rouge · L', 2)
    await pickVariant(page, 'Rouge · M', 1)
    await expect(page.getByText(`6 × ${tshirt.name}`).first()).toBeVisible()

    // Two clicks only (start, end): a third would start a new selection. The
    // 11th stays inside the range, so the seeded unavailability overlaps it.
    await pickNextMonthDay(page, PERIOD_DAYS[0])
    await pickNextMonthDay(page, PERIOD_DAYS[2])

    await expect(page.locator('textarea').first()).toHaveValue(
      /- 3 × T-shirt Communo Jaune · M\n- 2 × T-shirt Communo Rouge · L\n- 1 × T-shirt Communo Rouge · M/,
      { timeout: 10_000 }
    )

    await page.getByRole('button', { name: /Envoyer ma demande/i }).click()
    await expect(
      page.getByText('En attente', { exact: true }).first()
    ).toBeVisible({
      timeout: 20_000,
    })

    // The sheet now lists the pending booking: remember its page.
    // No stable container exists for the related-bookings list; the pending
    // booking is the only booking link on a freshly reloaded DB.
    const link = page.locator('a[href*="/bookings/"]').first()
    await expect(link).toBeVisible({ timeout: 20_000 })
    bookingPath = (await link.getAttribute('href')) ?? ''
    expect(bookingPath).toMatch(/\/bookings\/[^/]+$/)
    await context.close()
  })

  test('owner sees the conflict and proposes an adjustment', async ({
    page,
  }) => {
    // Pending requests already count, so one unavailable day on top of the
    // 6 requested units leaves a single Rouge·L free (stock 2, asked 2).
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await seedOwnerUnavailability(page)

    await page.goto(bookingPath, { waitUntil: 'domcontentloaded' })
    const optionsTab = page.getByRole('button', { name: /Options & unités/ })
    await expect(optionsTab).toBeVisible({ timeout: 90_000 })
    await expect(optionsTab).toContainText('3')
    await optionsTab.click()

    await expect(page.getByText('Conflit détecté')).toBeVisible({
      timeout: 20_000,
    })
    await expect(
      page.getByText('Rouge · L : 2 demandés, 1 disponible(s)')
    ).toBeVisible()
    // Accepting is blocked while a line exceeds what is free.
    await expect(
      page.getByRole('button', { name: 'Accepter la demande' })
    ).toBeDisabled()

    await page.getByRole('button', { name: 'Proposer un ajustement' }).click()

    // The proposal is capped to the availability; the request stays struck.
    const rougeL = page.getByRole('row', { name: /Rouge · L/ })
    await expect(rougeL.getByRole('spinbutton')).toHaveValue('1')
    await expect(rougeL.locator('s')).toHaveText('2')

    await page.getByRole('button', { name: 'Envoyer la proposition' }).click()
    await expect(
      page.getByText('Contre-proposition', { exact: true }).first()
    ).toBeVisible({
      timeout: 20_000,
    })
  })

  test('borrower accepts the counter-proposal', async ({ browser }) => {
    const context = await marionContext(browser)
    const page = await context.newPage()
    await page.goto(bookingPath, { waitUntil: 'domcontentloaded' })

    await expect(page.getByText(/Le propriétaire propose : /)).toBeVisible({
      timeout: 90_000,
    })
    await expect(page.getByText(/Rouge · L/).first()).toBeVisible()

    await page.getByRole('button', { name: 'Accepter', exact: true }).click()
    await expect(
      page.getByText('Confirmé', { exact: true }).first()
    ).toBeVisible({
      timeout: 20_000,
    })
    await context.close()
  })
})
