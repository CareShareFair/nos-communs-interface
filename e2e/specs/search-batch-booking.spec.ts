import type { APIRequestContext, Request } from '@playwright/test'

import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

// Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts).
const NEW_SEARCH_FEATURE_FLAG = 'new-search'

/** Local `YYYY-MM-DD`, `days` from today: always in the future, whatever the run date. */
const dayFromToday = (days: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const pad = (value: number) => String(value).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const isBatch = (request: Request): boolean =>
  request.method() === 'POST' &&
  (request.postData() ?? '').includes('SearchCreateBookingBatch')

/**
 * Cancels the requests the batch sent (`cancel` transition, as the applicant), with the very
 * headers the page sent it with: the run leaves no pending request to the lenders behind.
 */
const cancelRequests = async (
  request: APIRequestContext,
  batch: Request,
  bookingIds: string[]
) => {
  const headers = await batch.allHeaders()
  for (const id of bookingIds) {
    const response = await request.post(batch.url(), {
      headers: {
        'content-type': 'application/json',
        authorization: headers.authorization ?? '',
        ...(headers['x-communo-context-iri']
          ? { 'x-communo-context-iri': headers['x-communo-context-iri'] }
          : {}),
      },
      data: {
        query:
          'mutation E2eCancelBatchLine($id: ID!) { changeStatusMaterialBooking(input: {id: $id, transition: "cancel"}) { materialBooking { id status } } }',
        variables: { id },
      },
    })
    expect(response.ok()).toBe(true)
  }
}

/**
 * "Book the N at once" (US-28, COM-281), on the development data: nobody lends 8 chairs alone,
 * the « Maisons des associations » do together (lots counted as one unit each). Leny books in
 * his own name: the fixtures have no community of his whose scope reaches a combination that
 * covers the need — a community context is covered by the Vitest suite of the dialog.
 *
 * The requests are real: the run cancels them at the end (see `cancelRequests`), so the lenders
 * keep no pending request and the next run is not refused as `already_requested`.
 */
test.describe('Search: book the lines of a combination at once (new-search flag, COM-281)', () => {
  test.beforeEach(async ({ page }) => {
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
    await page.goto('/')
    // The person's own name: no community context left by an earlier journey.
    await page.evaluate(() => {
      localStorage.removeItem('contextIri')
      localStorage.removeItem('contextName')
    })
  })

  test('the combination is sent as one request per line, piled in a toast', async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000)
    const from = dayFromToday(24)
    await page.goto(`/pooling?q=chaise&qty=8&from=${from}`)

    // The yellow banner: no single lender, several together.
    await page
      .getByRole('button', { name: 'Voir la combinaison' })
      .click({ timeout: 30_000 })
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveAccessibleName(/^8 unités en \d+ retraits$/)
    const lines = dialog
      .getByRole('list', { name: 'Matériels de la combinaison' })
      .getByRole('listitem')
    const count = await lines.count()
    expect(count).toBeGreaterThan(1)

    await dialog
      .getByRole('button', { name: `Réserver les ${count} en une fois` })
      .click()
    await expect(dialog).toHaveAccessibleName(
      `Confirmer ${count} demandes en votre nom`
    )
    // One line for the dates and the figures, one micro-card per request.
    await expect(dialog.getByTestId('batch-summary')).toHaveText(
      new RegExp(`· 8 unités · ${count} demandes$`)
    )
    await expect(
      dialog.getByRole('list', { name: 'Destinataires' }).getByRole('listitem')
    ).toHaveCount(count)
    const message = dialog.getByRole('textbox', {
      name: 'Message commun (facultatif)',
    })
    await expect(message).toHaveAccessibleDescription(/Entrée\s*pour envoyer/)
    await message.fill('Bonjour, c’est pour la fête de quartier.')

    const send = dialog.getByRole('button', {
      name: `Envoyer les ${count} demandes`,
    })
    // "Send" acts once the materials of the batch are known.
    await expect(send).not.toHaveAttribute('aria-disabled', 'true')
    const batchRequest = page.waitForRequest(isBatch)
    await send.click()
    const batch = await batchRequest
    const answer = (await (await batch.response())?.json()) as {
      data?: {
        createBookingBatch?: { bookingBatch?: { reportJson: string } }
      }
    }
    const report = JSON.parse(
      answer.data?.createBookingBatch?.bookingBatch?.reportJson ?? '[]'
    ) as Array<{ status: string; bookingId: string | null }>
    const sent = report
      .map((line) => line.bookingId)
      .filter((id): id is string => id !== null)

    try {
      // Every line went: the dialog closes, the requests are a pile of cards in a toast.
      await expect(dialog).toBeHidden()
      const stack = page.locator('.Toastify').getByTestId('batch-success')
      await expect(stack).toContainText(`${count} demandes envoyées`)
      await expect(stack.getByTestId('batch-success-count')).toHaveText(
        String(count)
      )
      await expect(stack.getByText(/Lot de \d+ chaises/)).toHaveCount(1)
      await stack
        .getByRole('button', { name: `Voir les ${count} demandes` })
        .click()
      await expect(stack.getByText(/Lot de \d+ chaises/)).toHaveCount(count)

      // The requests are in "Mes réservations".
      await stack
        .getByRole('link', { name: 'Les retrouver dans mes réservations' })
        .click()
      await page.waitForURL('**/my/bookings/requests')
      await expect(page.getByText(/Lot de \d+ chaises/).first()).toBeVisible({
        timeout: 20_000,
      })
    } finally {
      await cancelRequests(request, batch, sent)
    }
  })
})
