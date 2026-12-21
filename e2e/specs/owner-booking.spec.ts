import type { APIRequestContext, Page, Request } from '@playwright/test'

import { SearchPage } from '../pages/SearchPage'
import { expect, test } from '../support/test'

/**
 * The owner books his own material (RESA-053), on the development data: Leny owns the « Scie
 * radiale à onglet » in his own name. No request to send — the last step offers the estimated
 * price, which he lowers, and a private note; the booking is confirmed at once.
 *
 * The booking is real: the run deletes it at the end, so the dates are free for the next run.
 */

const SLUG = 'scie-radiale-a-onglet'

const isApply = (request: Request): boolean =>
  request.url().includes('/graphql') &&
  (request.postData() ?? '').includes('BookingSummaryApplyBooking')

const deleteBooking = async (
  request: APIRequestContext,
  apply: Request,
  id: string
) => {
  const headers = await apply.allHeaders()
  const response = await request.post(apply.url(), {
    headers: {
      'content-type': 'application/json',
      authorization: headers.authorization ?? '',
    },
    data: {
      query:
        'mutation E2eDeleteOwnerBooking($id: ID!) { deleteMaterialBooking(input: {id: $id}) { materialBooking { id } } }',
      variables: { id },
    },
  })
  expect(response.ok()).toBe(true)
}

/** Click a day of the second visible month, so that it is always in the future. */
const pickDay = (page: Page, day: string) =>
  page.getByText(day, { exact: true }).nth(1).click()

test.describe('Owner booking: confirmed at once (RESA-053)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    // His own name: no community context left by an earlier journey.
    await new SearchPage(page).ensurePersonalContext()
  })

  test('the owner books at a lower price with a note, and it is confirmed', async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000)
    await page.goto(`/pooling/${SLUG}`, { waitUntil: 'domcontentloaded' })
    await page
      .getByRole('button', { name: /^Réserver$/ })
      .first()
      .click({ timeout: 90_000 })
    await expect(page.getByText('Vérifiez la dispo')).toBeVisible({
      timeout: 20_000,
    })

    await pickDay(page, '20')
    await pickDay(page, '21')

    // The owner's last step: no message to the owner, a direct confirmation.
    await expect(
      page.getByText(/Vous réservez votre propre matériel/)
    ).toBeVisible({ timeout: 20_000 })
    await expect(
      page.getByRole('button', { name: /Envoyer ma demande/ })
    ).toHaveCount(0)

    const price = page.getByRole('spinbutton')
    await expect(price).toBeVisible()
    const estimate = Number(await price.getAttribute('max'))
    expect(estimate).toBeGreaterThan(0)
    const lowered = Math.floor(estimate / 2)

    // Above the estimate: refused before anything is sent.
    await price.fill(String(estimate + 10))
    await expect(
      page.getByText('Le prix ne peut pas dépasser le prix estimé.')
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Confirmer la réservation' })
    ).toBeDisabled()

    await price.fill(String(lowered))
    await page
      .getByRole('textbox', { name: /Note privée/ })
      .fill('Prêtée à Paul (e2e)')

    const applyRequest = page.waitForRequest(isApply)
    const applyResponse = page.waitForResponse((r) => isApply(r.request()))
    await page.getByRole('button', { name: 'Confirmer la réservation' }).click()

    const apply = await applyRequest
    const body = await (await applyResponse).json()
    const booking = body.data?.changeStatusMaterialBooking?.materialBooking
    expect(booking, JSON.stringify(body)).toBeTruthy()

    try {
      expect(JSON.parse(apply.postData() ?? '{}').variables).toMatchObject({
        ownerNote: 'Prêtée à Paul (e2e)',
        ownerPriceInEuros: lowered,
      })
      expect(booking.status).toBe('confirmed')
      expect(booking.price).toBe(lowered * 100)
      await expect(page.getByText('Réservation confirmée ✅')).toBeVisible({
        timeout: 20_000,
      })
      await expect(
        page.getByText(
          'Les dates sont bloquées dans le calendrier du matériel.'
        )
      ).toBeVisible()
    } finally {
      await deleteBooking(request, apply, booking.id)
    }
  })
})
