import { testData } from '../fixtures/test-data'
import { enableFeatureFlags } from '../support/featureFlags'
import { expect, test } from '../support/test'

// Key of `useNewSearchFeature` (src/hooks/featureFlags/useNewSearchFeature.ts).
const NEW_SEARCH_FEATURE_FLAG = 'new-search'

test.describe('Search results map (new-search flag, COM-265, COM-268)', () => {
  test.beforeEach(async ({ page }) => {
    await enableFeatureFlags(page, [NEW_SEARCH_FEATURE_FLAG])
  })

  test('switches from the grid to the map, whose pins open the preview', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.goto('/pooling')

    const views = page.getByRole('group', { name: 'Affichage' }).first()
    const grid = views.getByRole('button', { name: 'Grille' })
    await expect(grid).toHaveAttribute('aria-pressed', 'true', {
      timeout: 30_000,
    })
    await views.getByRole('button', { name: 'Carte' }).click()

    await page.waitForURL((url) => url.searchParams.get('view') === 'map')
    await expect(views.getByRole('button', { name: 'Carte' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    const map = page.getByRole('region', { name: 'Carte des résultats' })
    await expect(map).toBeVisible()
    // The rows stay beside the map: it is never the only way to a result.
    await expect(page.locator('a[aria-haspopup="dialog"]').first()).toBeVisible(
      { timeout: 30_000 }
    )

    const pins = map.getByTestId('search-map-pin')
    const clusters = map.getByTestId('search-map-cluster')
    const placeResults = map.getByTestId('search-map-place-result')
    await expect(pins.or(clusters).first()).toBeVisible({ timeout: 30_000 })

    // A group zooms in until it splits, or lists its results when they share a pickup place.
    for (
      let attempt = 0;
      attempt < 6 &&
      (await pins.count()) === 0 &&
      (await placeResults.count()) === 0;
      attempt++
    ) {
      await clusters.first().click()
      await page.waitForTimeout(1_000)
    }
    const listed = (await placeResults.count()) > 0
    const trigger = listed ? clusters.first() : pins.first()
    const target = listed ? placeResults.first() : pins.first()
    await expect(target).toBeVisible()
    // A pin is a named button: "name, N available, price".
    if (!listed) {
      await expect(target).toHaveAttribute('aria-label', /, /)
    }
    const slug = listed ? null : await target.getAttribute('data-slug')

    await target.click()

    await page.waitForURL((url) =>
      slug
        ? url.searchParams.get('preview') === slug
        : url.searchParams.has('preview')
    )
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { level: 2 })).toBeVisible({
      timeout: 15_000,
    })
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('keeps a pin inside the map once unfolded, near a side too', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1280, height: 900 })
    // Several cities: the fit zooms out, the pins fold, and some land near a side.
    await page.goto('/pooling?view=map&q=chaises')

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    const pins = map.getByTestId('search-map-pin')
    await expect(pins.first()).toBeVisible({ timeout: 30_000 })
    const region = await map.boundingBox()
    const inside = (
      box: { x: number; y: number; width: number; height: number } | null
    ) =>
      !!box &&
      !!region &&
      box.x >= region.x - 1 &&
      box.x + box.width <= region.x + region.width + 1 &&
      box.y >= region.y - 1 &&
      box.y + box.height <= region.y + region.height + 1

    // Hovered or focused, a pin unfolds to its card: laid from its point inwards near a side
    // (data-edge), it never leaves the map, which would cut it.
    for (const pin of await pins.all()) {
      await pin.hover()
      await page.waitForTimeout(250)
      expect(inside(await pin.boundingBox())).toBe(true)
      await page.mouse.move(0, 0)
    }
    const pin = pins.first()
    await pin.focus()
    await page.waitForTimeout(250)
    expect(inside(await pin.boundingBox())).toBe(true)
  })

  test('keeps the attribution and the wordmark of the engine above the sheet on a phone', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/pooling?view=map')

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    // Whatever the engine: the classes of its controls wear its own prefix.
    const attribution = map.locator(
      '.maplibregl-ctrl-attrib, .mapboxgl-ctrl-attrib'
    )
    await expect(attribution).toBeVisible({ timeout: 30_000 })
    // The licence of the map data, and the terms of an engine with a wordmark (Mapbox):
    // they stay in view, the sheet over the bottom of the map hides neither.
    const sheet = await page.getByTestId('search-map-sheet').boundingBox()
    const logo = map.locator('.mapboxgl-ctrl-logo')
    for (const control of [attribution, ...(await logo.all())]) {
      const box = await control.boundingBox()
      expect(box && sheet && box.y + box.height <= sheet.y).toBe(true)
    }
    // Its own strings speak the language of the page.
    await expect(
      map.getByRole('button', { name: 'Zoomer', exact: true })
    ).toBeVisible()
  })

  test('frames the pins of the row pointed at, and the row of the pin', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/pooling?view=map')

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    const markers = map
      .getByTestId('search-map-pin')
      .or(map.getByTestId('search-map-cluster'))
    await expect(markers.first()).toBeVisible({ timeout: 30_000 })

    // A row points at its pins (or at the group holding them), without a click.
    const rows = page.locator(
      '#search-results-column a[aria-haspopup="dialog"]'
    )
    const pointed = map.locator('[data-pointed="true"]')
    for (let index = 0; index < 3 && (await pointed.count()) === 0; index++) {
      await rows.nth(index).hover()
      await page.waitForTimeout(300)
    }
    await expect(pointed.first()).toBeVisible()
    await page.mouse.move(0, 0)
    await expect(pointed).toHaveCount(0)

    // A pin points at its row: the fixtures' only vehicle stands alone on the map.
    await page.goto('/pooling?view=map&q=v%C3%A9hicule')
    const pin = map.getByTestId('search-map-pin')
    await expect(pin).toHaveCount(1, { timeout: 30_000 })
    const framed = page.locator('#search-results-column a[data-pointed="true"]')
    await expect(framed).toHaveCount(0)
    await pin.hover()
    await expect(framed).toHaveCount(1)
    await page.mouse.move(0, 0)
    await expect(framed).toHaveCount(0)
  })

  test('pins each pickup place of a spread material with its units there, and points them together', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    // The fixtures' folding chairs: 30 units, 20 + 10 at two places of Gétigné, the test
    // user's own (hence "with mine").
    const { slug, name } = testData.materials.chaisePliante
    await page.goto(
      '/pooling?q=chaise+pliante&view=map&mine=1&around=map&bbox=-1.2640,47.0740,-1.2360,47.0860'
    )

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    const pins = map.locator(
      `[data-testid="search-map-pin"][data-slug="${slug}"]`
    )
    await expect(pins).toHaveCount(2, { timeout: 30_000 })
    // Its units at each place, never its whole stock twice.
    await expect(pins.nth(0)).toContainText(/\d+ ici/)
    await expect(pins.nth(1)).toContainText(/\d+ ici/)
    await expect(pins.nth(0)).toHaveAttribute(
      'aria-label',
      new RegExp(`^${name} — lieu de retrait 1 sur 2 : .+, \\d+ disponibles`)
    )

    const row = page
      .locator('#search-results-column a[aria-haspopup="dialog"]')
      .filter({ hasText: name })
      .first()
    await expect(row).toContainText('2 lieux de retrait')
    await row.hover()
    await expect(pins.and(map.locator('[data-pointed="true"]'))).toHaveCount(2)
    await page.mouse.move(0, 0)
    await expect(map.locator('[data-pointed="true"]')).toHaveCount(0)
  })

  test('searches the area of the map once moved, and goes back when its chip is removed', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/pooling?view=map')

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    await expect(
      map
        .getByTestId('search-map-pin')
        .or(map.getByTestId('search-map-cluster'))
        .first()
    ).toBeVisible({ timeout: 30_000 })
    // Placing the results moves the map, but that is not the user's doing.
    const searchArea = page.getByRole('button', {
      name: 'Rechercher dans cette zone',
    })
    await expect(searchArea).toBeHidden()

    // Drag the map: nothing is searched until asked.
    const box = await map.boundingBox()
    if (!box) {
      throw new Error('The map has no size')
    }
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 + 100 }
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 150, from.y + 60, { steps: 12 })
    await page.mouse.up()
    expect(new URL(page.url()).searchParams.has('bbox')).toBe(false)

    await searchArea.click()
    await page.waitForURL(
      (url) =>
        url.searchParams.get('around') === 'map' &&
        /^-?\d+(\.\d{1,4})?(,-?\d+(\.\d{1,4})?){3}$/.test(
          url.searchParams.get('bbox') ?? ''
        )
    )
    const chips = page.getByRole('group', { name: 'Filtres actifs' })
    await expect(chips.getByText('Zone de la carte')).toBeVisible({
      timeout: 15_000,
    })
    await expect(searchArea).toBeHidden()

    await chips
      .getByRole('button', { name: 'Retirer le filtre Zone de la carte' })
      .click()
    await page.waitForURL(
      (url) => !url.searchParams.has('bbox') && !url.searchParams.has('around')
    )
    await expect(chips.getByText('Zone de la carte')).toBeHidden()
  })

  test('marks the seats of my communities discreetly, each a button that searches in it', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/pooling?view=map')

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    await expect(
      map
        .getByTestId('search-map-pin')
        .or(map.getByTestId('search-map-cluster'))
        .first()
    ).toBeVisible({ timeout: 30_000 })

    // A seat is a small avatar (the results stay bigger and above it), named for what it does.
    const seats = map.getByTestId('map-seat')
    await expect(seats.first()).toBeAttached({ timeout: 15_000 })
    await expect(seats.first()).toHaveAttribute(
      'aria-label',
      /^Sièges? de .+ : (chercher dans cette communauté|choisir une communauté)$/
    )
    // Every seat is visible and clickable: those that would stack share one avatar, with a
    // badge counting the others. Avatars stand at least GROUP_DISTANCE (seatGroups.ts: a
    // width plus the overhang of a "+N" badge) apart, centre to centre, so neither an avatar
    // nor a badge ever covers a neighbour.
    const GROUP_DISTANCE = 36
    const centres = []
    for (const seat of await seats.all()) {
      await expect(seat).toBeVisible()
      const box = await seat.boundingBox()
      expect(box && box.width <= 32 && box.height <= 32).toBe(true)
      if (box) {
        centres.push({ x: box.x + box.width / 2, y: box.y + box.height / 2 })
      }
    }
    for (const [i, a] of centres.entries()) {
      for (const b of centres.slice(i + 1)) {
        // 1 px of tolerance: the engine rounds the position of its markers.
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(
          GROUP_DISTANCE - 1
        )
      }
    }

    // On Tab, the results come before the seats, which are secondary landmarks.
    await map.locator('canvas').focus()
    await page.keyboard.press('Tab')
    const firstStop = await page.evaluate(
      () => document.activeElement?.getAttribute('data-testid') ?? ''
    )
    expect(['search-map-pin', 'search-map-cluster']).toContain(firstStop)

    // Reachable with the keyboard, whatever the map lays over it: "where" becomes the
    // community — picked from the list of a shared avatar, or directly from a lone one.
    const stacked = seats.filter({ has: page.locator('[class*="seat-count"]') })
    if ((await stacked.count()) > 0) {
      const group = stacked.first()
      await expect(group).toHaveAttribute('aria-expanded', 'false')
      const count = Number(await group.getAttribute('data-count'))
      await group.focus()
      await page.keyboard.press('Enter')
      const entries = map.getByTestId('map-seat-pick')
      await expect(entries).toHaveCount(count)
      await expect(entries.first()).toBeFocused()
      await expect(group).toHaveAttribute('aria-expanded', 'true')
      const slug = await entries.first().getAttribute('data-slug')
      await page.keyboard.press('Enter')
      await page.waitForURL((url) => url.searchParams.get('in') === `c:${slug}`)
    } else {
      const seat = seats.first()
      const slug = await seat.getAttribute('data-slug')
      expect(slug).toBeTruthy()
      await seat.focus()
      await page.keyboard.press('Enter')
      await page.waitForURL((url) => url.searchParams.get('in') === `c:${slug}`)
    }
  })

  test('grows a pin the pointer rests on into a larger card, which folds once left', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width: 1280, height: 900 })
    // The fixtures' only vehicle stands alone on the map.
    await page.goto('/pooling?view=map&q=v%C3%A9hicule')

    const map = page.getByRole('region', { name: 'Carte des résultats' })
    const pin = map.getByTestId('search-map-pin')
    await expect(pin).toHaveCount(1, { timeout: 30_000 })
    const card = map.getByTestId('search-map-hover-card')
    const name = (await pin.getAttribute('aria-label'))?.split(',')[0] ?? ''

    // Passing over a pin does not open it; resting on it does.
    const box = await pin.boundingBox()
    if (!box) {
      throw new Error('The pin has no box')
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await expect(card).toHaveAttribute('data-phase', 'open', { timeout: 2_000 })
    await expect(card).toContainText(name)
    // Over the other markers, and inside the map.
    const region = await map.boundingBox()
    const grown = await card.boundingBox()
    expect(
      !!region &&
        !!grown &&
        grown.x >= region.x &&
        grown.y >= region.y &&
        grown.x + grown.width <= region.x + region.width &&
        grown.y + grown.height <= region.y + region.height
    ).toBe(true)
    // Its row stays framed while the pointer is on the card.
    await expect(
      page.locator('#search-results-column a[data-pointed="true"]')
    ).toHaveCount(1)

    // Escape folds it.
    await page.keyboard.press('Escape')
    await expect(card).toHaveCount(0)

    // Leaving the card folds it too.
    await page.mouse.move(region!.x + 5, region!.y + region!.height - 5)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await expect(card).toHaveAttribute('data-phase', 'open', { timeout: 2_000 })
    await page.mouse.move(region!.x + 5, region!.y + region!.height - 5)
    await expect(card).toHaveCount(0)

    // A click on the card does what a click on the pin does: the preview.
    const slug = await pin.getAttribute('data-slug')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await expect(card).toHaveAttribute('data-phase', 'open', { timeout: 2_000 })
    // At its centre, as the pointer is: no scroll that would slide the page under it.
    const open = await card.boundingBox()
    await page.mouse.click(
      open!.x + open!.width / 2,
      open!.y + open!.height / 2
    )
    await page.waitForURL((url) => url.searchParams.get('preview') === slug)
  })

  test('reads a former list link as the grid', async ({ page }) => {
    await page.goto('/pooling?view=list')

    await page.waitForURL((url) => !url.searchParams.has('view'))
    await expect(
      page
        .getByRole('group', { name: 'Affichage' })
        .first()
        .getByRole('button', { name: 'Grille' })
    ).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 })
  })
})
