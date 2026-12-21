import type { Page } from '@playwright/test'

import { testData } from '../fixtures/test-data'
import { SearchPage } from '../pages/SearchPage'
import { expect, test } from '../support/test'

/**
 * Booking journeys on the "Salle de réunion des mimosas" — a Gétigné Collectif
 * (circle-owned) material seeded with every period type (hour/day/weekend/week)
 * and therefore eligible for both hourly and recurring bookings.
 *
 * Authenticated as Leny (storageState, see playwright.config.ts). The suite
 * runs once against a freshly reloaded DB (global-setup), so the three tests
 * book distinct dates to avoid colliding with each other.
 */

const salle = testData.materials.salleMimosas

/** Open a material sheet and reveal its availability planning. */
async function openBooking(page: Page, slug: string): Promise<void> {
  await page.goto(`/pooling/${slug}`, { waitUntil: 'domcontentloaded' })
  const cta = page.getByRole('button', { name: /Emprunter|Réserver/i }).first()
  // Generous timeout: the Next dev server compiles the route on first hit
  // (cold start right after the fixtures reload can take a while).
  await expect(cta).toBeVisible({ timeout: 90_000 })
  await cta.click()
  // Two month calendars render once the planning is open.
  await expect(page.getByText('Vérifiez la dispo')).toBeVisible({
    timeout: 20_000,
  })
}

/**
 * Click a day cell. Days are plain <p> cells; the `monthIndex` selects which of
 * the two visible months (0 = current, 1 = next). Picking from the *next* month
 * keeps the day in the future regardless of the wall-clock date.
 */
async function pickDay(page: Page, day: string, monthIndex = 1): Promise<void> {
  await page.getByText(day, { exact: true }).nth(monthIndex).click()
}

/** The booking request succeeded → the sheet shows the pending booking. */
async function expectRequestSent(page: Page): Promise<void> {
  await expect(page.getByText(/En attente/i).first()).toBeVisible({
    timeout: 20_000,
  })
}

test.describe('Booking flows (Salle des mimosas)', () => {
  // Serial: the three tests book the same single-instance material, so running
  // them sequentially avoids contention (and warms the route after the first,
  // cold-compiled hit). Generous timeout for that cold compile + DB reload.
  test.describe.configure({ mode: 'serial', timeout: 120_000 })

  // Leny's own name (RESA-001 to 003): in the Gétigné Collectif context left by an earlier
  // journey, he would book the room as its owner, which is confirmed at once (RESA-053).
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await new SearchPage(page).ensurePersonalContext()
  })

  test('one-off daily booking — sends a request', async ({ page }) => {
    await openBooking(page, salle.slug)

    // Default mode is "À la journée": pick a 2-day range in the next month.
    await pickDay(page, '10')
    await pickDay(page, '12')

    await page.getByRole('button', { name: /Envoyer ma demande/i }).click()
    await expectRequestSent(page)
  })

  test('hourly booking — sends a request', async ({ page }) => {
    await openBooking(page, salle.slug)

    // Switch to hourly. The mode switch is a Chakra SegmentGroup whose items are
    // <label>s wrapping a hidden input — click the label backing value="single"
    // (clicking the visible text doesn't reliably toggle the segment).
    const hourlySegment = page
      .locator('label')
      .filter({ has: page.locator('input[value="single"]') })
      .first()
    await expect(hourlySegment).toBeVisible({ timeout: 15_000 })
    await hourlySegment.click()
    await expect(page.locator('input[value="single"]')).toBeChecked()

    // In hourly mode the time-slot pickers (start/end default to 09:00–10:00)
    // only appear once a day is selected.
    await pickDay(page, '15')
    await expect(page.getByText(/Heure de début/i)).toBeVisible({
      timeout: 10_000,
    })

    // Wait for the estimate to settle before submitting (avoids a race where the
    // click lands while the price is still recomputing for the picked slot).
    await expect(page.getByText(/Prix total/i)).toBeVisible({ timeout: 10_000 })
    await page.getByRole('button', { name: /Envoyer ma demande/i }).click()
    await expectRequestSent(page)
  })

  test('recurring booking — exposes the recurrence configuration', async ({
    page,
  }) => {
    await openBooking(page, salle.slug)
    await pickDay(page, '8')

    // "Type de réservation" is a native <select>.
    await page
      .locator('select')
      .filter({
        has: page.locator('option', { hasText: 'Demande récurrente' }),
      })
      .first()
      .selectOption({ label: 'Demande récurrente' })

    // A first-run product tour overlays the panel — closing it marks it done.
    await page
      .locator('.driver-popover-close-btn')
      .click({ timeout: 3_000 })
      .catch(() => page.keyboard.press('Escape'))

    // The recurrence configuration is now usable (visible UI, not <select> options):
    // the occurrence-count field and the per-occurrence start-time selector.
    await expect(page.getByText(/Nombre d'occurrences/i)).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByText(/Répéter le/i)).toBeVisible()
  })
})
