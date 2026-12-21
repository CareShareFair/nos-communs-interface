import { expect, test } from '../support/test'

test.describe('Communities map', () => {
  test('shows the referenced communities at their seats and opens one', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    // The view picked last is remembered: open the map view directly.
    await page.addInitScript(() =>
      localStorage.setItem('discover-communities-view-mode', 'map')
    )
    // The engine's worker is served same-origin, as JavaScript.
    const worker = page.waitForResponse((response) =>
      /\/(maplibre-gl-worker\.mjs|mapbox-gl-csp-worker\.js)/.test(
        response.url()
      )
    )
    await page.goto('/communities/discover')

    const workerResponse = await worker
    expect(workerResponse.status()).toBe(200)
    expect(workerResponse.headers()['content-type']).toContain(
      'text/javascript'
    )

    const map = page.getByRole('region', { name: 'Carte des communautés' })
    await expect(map.locator('canvas')).toBeVisible({ timeout: 30_000 })
    const seats = map.getByTestId('map-seat')
    await expect(seats.first()).toBeVisible({ timeout: 30_000 })
    await expect(seats.first()).toHaveAttribute(
      'aria-label',
      /^.+ : (voir la communauté|choisir une communauté)$/
    )

    // A lone seat opens its community; a shared one lists them first.
    const seat = seats.first()
    const count = Number(await seat.getAttribute('data-count'))
    await seat.click()
    if (count > 1) {
      const entries = map.getByTestId('map-seat-pick')
      await expect(entries).toHaveCount(count)
      await entries.first().click()
    }
    await expect(
      page.getByRole('dialog').getByText('Découvrir la communauté')
    ).toBeVisible()
  })
})
