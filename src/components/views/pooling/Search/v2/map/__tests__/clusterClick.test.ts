import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { openCluster } from '../clusterClick'
import type { ResultPinProperties } from '../hitsToGeoJson'

const popups = vi.hoisted(
  () =>
    [] as Array<{
      options: Record<string, unknown>
      element: HTMLElement | null
      removed: boolean
    }>
)

vi.mock('@/config/map/engine', () => {
  class FakePopup {
    record: (typeof popups)[number]
    listeners: Record<string, Array<() => void>> = {}
    constructor(options: Record<string, unknown>) {
      this.record = { options, element: null, removed: false }
      popups.push(this.record)
    }
    setLngLat() {
      return this
    }
    setDOMContent(element: HTMLElement) {
      this.record.element = element
      return this
    }
    addTo() {
      if (this.record.element) {
        document.body.appendChild(this.record.element)
      }
      return this
    }
    on(event: string, listener: () => void) {
      ;(this.listeners[event] ??= []).push(listener)
      return this
    }
    remove() {
      if (this.record.removed) {
        return this
      }
      this.record.removed = true
      this.record.element?.remove()
      this.listeners.close?.forEach((listener) => listener())
      return this
    }
  }

  return {
    mapEngine: () => ({
      gl: { Popup: FakePopup },
      clusterLeaves: (source: FakeSource) => source.leaves(),
      clusterExpansionZoom: (source: FakeSource) => source.expansionZoom(),
    }),
  }
})

/** What the engine reads of a clustered source, here answered by the test. */
type FakeSource = {
  leaves: () => Promise<GeoJSON.Feature[]>
  expansionZoom: () => Promise<number>
}

const pin = (slug: string, rank: number): ResultPinProperties => ({
  id: `${slug}:0`,
  slug,
  shortName: slug,
  picture: null,
  detail: 'Gratuit',
  ariaLabel: `${slug}, 1 disponible, Gratuit`,
  relation: 'none',
  rank,
})

const leaf = (
  properties: ResultPinProperties,
  coordinates: [number, number]
): GeoJSON.Feature => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties,
})

const SEAT: [number, number] = [4.83, 45.76]

/** Lets the answers of the source (promises) come in. */
const settle = async () => {
  for (let turn = 0; turn < 5; turn += 1) {
    await Promise.resolve()
  }
}

const setup = async ({
  leaves,
  expansionZoom = 12,
  maxZoom = 17,
}: {
  leaves: GeoJSON.Feature[]
  expansionZoom?: number
  maxZoom?: number
}) => {
  const map = {
    easeTo: vi.fn(),
    getContainer: () => ({ clientHeight: 600 }),
    getPadding: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    getMaxZoom: () => maxZoom,
  }
  const source: FakeSource = {
    leaves: () => Promise.resolve(leaves),
    expansionZoom: () => Promise.resolve(expansionZoom),
  }
  const trigger = document.createElement('button')
  trigger.textContent = 'group'
  document.body.appendChild(trigger)
  trigger.focus()
  const onOpen = vi.fn()

  openCluster({
    map: map as unknown as MapLibreMap,
    source: source as unknown as GeoJSONSource,
    clusterId: 1,
    center: SEAT,
    trigger,
    motion: (duration) => duration,
    onOpen,
    clusterLabel: (count) => `${count} résultats ici`,
    placeLabel: (count) => `${count} matériels à ce lieu de retrait`,
    closeLabel: 'Fermer la liste',
    insets: { top: 0, bottom: 0 },
    onPopup: () => {},
  })
  await settle()

  return { map, trigger, onOpen }
}

const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (element) =>
      (element.getAttribute('aria-label') ?? element.textContent) === name
  )

beforeEach(() => {
  popups.length = 0
  document.body.replaceChildren()
})

describe('openCluster', () => {
  it('lists the results sharing a pickup place, with a translated close button', async () => {
    await setup({
      leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), SEAT)],
    })

    expect(popups).toHaveLength(1)
    // Ours, in the header of the list (`mapPopupContent`).
    expect(popups[0].options.closeButton).toBe(false)
    expect(
      document.querySelector(
        'ul[aria-label="2 matériels à ce lieu de retrait"]'
      )
    ).not.toBeNull()
    expect(document.activeElement?.textContent).toBe(
      'barnum, 1 disponible, Gratuit'
    )
    expect(button('Fermer la liste')).toBeDefined()
  })

  it('gives the focus back to the group when the list is closed', async () => {
    const { trigger } = await setup({
      leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), SEAT)],
    })

    button('Fermer la liste')?.click()

    expect(popups[0].removed).toBe(true)
    expect(trigger).toHaveFocus()
  })

  it('gives the focus back to the group on Escape', async () => {
    const { trigger } = await setup({
      leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), SEAT)],
    })

    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    )

    expect(popups[0].removed).toBe(true)
    expect(trigger).toHaveFocus()
  })

  it('closes on Escape from its close button too', async () => {
    const { trigger } = await setup({
      leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), SEAT)],
    })
    const close = button('Fermer la liste')!
    close.focus()

    close.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    )

    expect(popups[0].removed).toBe(true)
    expect(trigger).toHaveFocus()
  })

  it('closes once the focus leaves it, leaving the focus where it went', async () => {
    vi.useFakeTimers()
    try {
      await setup({
        leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), SEAT)],
      })
      const after = document.createElement('button')
      document.body.appendChild(after)
      const close = button('Fermer la liste')!
      close.focus()

      // Tab past the close button.
      after.focus()
      vi.runAllTimers()

      expect(popups[0].removed).toBe(true)
      expect(after).toHaveFocus()
    } finally {
      vi.useRealTimers()
    }
  })

  it('stays open while the focus moves inside it', async () => {
    vi.useFakeTimers()
    try {
      await setup({
        leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), SEAT)],
      })

      button('Fermer la liste')!.focus()
      vi.runAllTimers()

      expect(popups[0].removed).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('opens a picked result without taking the focus back to the group', async () => {
    const { trigger, onOpen } = await setup({
      leaves: [leaf(pin('barnum', 25), SEAT), leaf(pin('sono', 26), SEAT)],
    })

    button('sono, 1 disponible, Gratuit')?.click()

    expect(onOpen).toHaveBeenCalledWith('sono', trigger, 26)
    expect(popups[0].removed).toBe(true)
    expect(trigger).not.toHaveFocus()
  })

  it('zooms in on a group that splits further in', async () => {
    const { map } = await setup({
      leaves: [leaf(pin('barnum', 1), SEAT), leaf(pin('sono', 2), [4.9, 45.8])],
      expansionZoom: 12,
    })

    // A move the user asked for: the map then offers to search the area.
    expect(map.easeTo).toHaveBeenCalledWith(
      expect.objectContaining({ zoom: 12 }),
      { userMove: true }
    )
    expect(popups).toHaveLength(0)
  })

  it('lists a group that would only split beyond the deepest zoom', async () => {
    const { map } = await setup({
      leaves: [
        leaf(pin('barnum', 1), SEAT),
        leaf(pin('sono', 2), [4.8301, 45.7601]),
      ],
      expansionZoom: 18,
      maxZoom: 17,
    })

    expect(
      vi.mocked(map.easeTo).mock.calls.some(([options]) => options?.zoom === 18)
    ).toBe(false)
    expect(popups).toHaveLength(1)
    expect(
      document.querySelector('ul[aria-label="2 résultats ici"]')
    ).not.toBeNull()
  })

  it('lists a material with a pin at two places in the group once, and counts it once', async () => {
    await setup({
      leaves: [
        leaf({ ...pin('chaise', 1), id: 'chaise:0' }, SEAT),
        leaf({ ...pin('chaise', 1), id: 'chaise:1' }, [4.8301, 45.7601]),
        leaf(pin('sono', 2), [4.8302, 45.7602]),
      ],
      expansionZoom: 18,
      maxZoom: 17,
    })

    const list = document.querySelector('ul[aria-label="2 résultats ici"]')
    expect(list).not.toBeNull()
    expect(list?.querySelectorAll('li')).toHaveLength(2)
  })
})
