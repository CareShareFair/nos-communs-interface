import { renderHook } from '@testing-library/react'
import type { LayerSpecification, Map as MapLibreMap } from 'maplibre-gl'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { CircleSeat } from '../circleSeats'
import {
  SEAT_LABEL_LAYER,
  SEAT_SLOT_IMAGE,
  SEAT_SLOT_LAYER,
  type SeatCollection,
  SEATS_SOURCE,
} from '../seatLayers'
import { useSeatLandmarks } from '../useSeatLandmarks'

type FakeMap = ReturnType<typeof fakeMap>

/** The markers the engine would position, with the element and point of each. */
const markers = vi.hoisted(() => {
  const added: Array<{
    element: HTMLElement
    lngLat: [number, number] | null
    removed: boolean
  }> = []

  return { added, reset: () => added.splice(0) }
})

vi.mock('@/config/map/engine', () => {
  const gl = {
    Marker: class {
      private readonly record: (typeof markers.added)[number]

      constructor({ element }: { element: HTMLElement }) {
        this.record = { element, lngLat: null, removed: false }
        markers.added.push(this.record)
      }

      setLngLat(lngLat: [number, number]) {
        this.record.lngLat = lngLat

        return this
      }

      addTo(map: { getCanvasContainer: () => HTMLElement }) {
        map.getCanvasContainer().appendChild(this.record.element)

        return this
      }

      remove() {
        this.record.removed = true
        this.record.element.remove()
      }

      getElement() {
        return this.record.element
      }
    },
    Popup: class {
      private content: HTMLElement | null = null
      private readonly onClose: Array<() => void> = []

      setLngLat() {
        return this
      }

      setDOMContent(content: HTMLElement) {
        this.content = content

        return this
      }

      addTo(map: { getContainer: () => HTMLElement }) {
        if (this.content) {
          map.getContainer().appendChild(this.content)
        }

        return this
      }

      on(event: string, handler: () => void) {
        if (event === 'close') {
          this.onClose.push(handler)
        }

        return this
      }

      remove() {
        this.content?.remove()
        this.onClose.forEach((handler) => handler())

        return this
      }
    },
  }

  return { mapEngine: () => ({ gl }) }
})

const seat = (
  id: string,
  lng: number,
  lat: number,
  name = `Seat ${id}`
): CircleSeat => ({
  id,
  slug: id,
  name,
  lng,
  lat,
  logoUrl: null,
})

const fakeMap = ({ withResults = true } = {}) => {
  const container = document.createElement('div')
  const canvasContainer = document.createElement('div')
  container.append(canvasContainer)
  document.body.append(container)
  const layers: Array<{ layer: LayerSpecification; before?: string }> = []
  const sources = new Map<string, { setData: ReturnType<typeof vi.fn> }>()
  const images = new Set<string>()
  const listeners = new Map<string, Set<() => void>>()
  let removed = false
  const map = {
    layers,
    sources,
    images,
    canvasContainer,
    /** Pixels per degree: a zoom level of this flat projection. */
    scale: 100,
    remove: () => {
      removed = true
    },
    fire: (event: string) => listeners.get(event)?.forEach((fn) => fn()),
    on: vi.fn((event: string, fn: () => void) => {
      listeners.set(event, (listeners.get(event) ?? new Set()).add(fn))
    }),
    off: vi.fn((event: string, fn: () => void) => {
      listeners.get(event)?.delete(fn)
    }),
    project: ([lng, lat]: [number, number]) => ({
      x: lng * map.scale,
      y: -lat * map.scale,
    }),
    addSource: vi.fn((id: string) => {
      sources.set(id, { setData: vi.fn() })
    }),
    addLayer: vi.fn((layer: LayerSpecification, before?: string) => {
      layers.push({ layer, before })
    }),
    getLayer: (id: string) =>
      (withResults && id === 'search-results-anchor') ||
      layers.some(({ layer }) => layer.id === id)
        ? { id }
        : undefined,
    getSource: (id: string) => sources.get(id),
    removeLayer: vi.fn((id: string) => {
      layers.splice(
        layers.findIndex(({ layer }) => layer.id === id),
        1
      )
    }),
    removeSource: vi.fn((id: string) => {
      sources.delete(id)
    }),
    hasImage: (id: string) => images.has(id),
    addImage: vi.fn((id: string) => {
      images.add(id)
    }),
    removeImage: vi.fn((id: string) => {
      images.delete(id)
    }),
    getStyle: () => (removed ? undefined : { layers: [] }),
    getContainer: () => container,
    getCanvasContainer: () => canvasContainer,
  }

  return map
}

const lastData = (map: FakeMap): SeatCollection =>
  map.sources.get(SEATS_SOURCE)!.setData.mock.lastCall![0] as SeatCollection

const live = () => markers.added.filter((marker) => !marker.removed)

/** MutationObserver callbacks run as microtasks. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

const render = (
  map: FakeMap,
  seats: CircleSeat[],
  onPick?: (slug: string) => void
) =>
  renderHook(
    ({ seats: current }: { seats: CircleSeat[] }) =>
      useSeatLandmarks({
        map: map as unknown as MapLibreMap,
        seats: current,
        below: 'search-results-anchor',
        label: (name) => `Seat of ${name}`,
        groupLabel: (names) => `Seats of ${names.join(' and ')}`,
        closeLabel: 'Close the list',
        onPick,
      }),
    { initialProps: { seats } }
  )

describe('useSeatLandmarks', () => {
  beforeEach(() => {
    markers.reset()
    document.body.replaceChildren()
  })

  it('draws the names under the results, with the room of each avatar claimed above them', () => {
    const map = fakeMap()
    render(map, [seat('lvc', 4.84, 45.76)])

    expect(map.addImage).toHaveBeenCalledWith(
      SEAT_SLOT_IMAGE,
      expect.objectContaining({ width: expect.any(Number) }),
      expect.anything()
    )
    expect(map.addSource).toHaveBeenCalledWith(
      SEATS_SOURCE,
      expect.objectContaining({ type: 'geojson' })
    )
    // Bottom to top: the names, then the slots of the avatars; all under the results.
    expect(map.layers.map(({ layer }) => layer.id)).toEqual([
      SEAT_LABEL_LAYER,
      SEAT_SLOT_LAYER,
    ])
    expect(
      map.layers.every(({ before }) => before === 'search-results-anchor')
    ).toBe(true)
    expect(lastData(map).features.map((f) => f.properties.id)).toEqual(['lvc'])
  })

  it('stays on top of the style when the map has no layer to go under', () => {
    const map = fakeMap({ withResults: false })
    render(map, [])

    expect(map.layers.every(({ before }) => before === undefined)).toBe(true)
  })

  it('places an avatar button on each seat, that picks its community', () => {
    const map = fakeMap()
    const onPick = vi.fn()
    render(map, [seat('lvc', 4.84, 45.76), seat('qcr', 5.84, 45.76)], onPick)

    expect(markers.added.map((marker) => marker.lngLat)).toEqual([
      [4.84, 45.76],
      [5.84, 45.76],
    ])
    const [lvc] = markers.added
    expect(lvc.element.tagName).toBe('BUTTON')
    expect(lvc.element).toHaveAttribute('aria-label', 'Seat of Seat lvc')
    lvc.element.click()
    expect(onPick).toHaveBeenCalledWith('lvc')
  })

  it('gives seats that would stack one avatar, which lists their communities to pick from', () => {
    const map = fakeMap()
    const onPick = vi.fn()
    render(
      map,
      [
        seat('mda', 4.84, 45.76, 'Maison des associations'),
        seat('cdf', 4.84, 45.76, 'Comité des fêtes'),
        seat('lvc', 5.84, 45.76),
      ],
      onPick
    )

    // One marker for the two seats at one address, named with both.
    expect(live().map((marker) => marker.lngLat)).toEqual([
      [4.84, 45.76],
      [5.84, 45.76],
    ])
    const [group] = live()
    expect(group.element.dataset.count).toBe('2')
    expect(group.element).toHaveAttribute(
      'aria-label',
      'Seats of Comité des fêtes and Maison des associations'
    )
    expect(lastData(map).features.map((f) => f.properties.name)).toEqual([
      'Comité des fêtes +1',
      'Seat lvc',
    ])

    // Its activation lists the communities; each entry picks one.
    group.element.click()
    const list = map.getContainer().querySelector('ul')
    expect(list).toHaveAttribute(
      'aria-label',
      'Seats of Comité des fêtes and Maison des associations'
    )
    const entries = list!.querySelectorAll('button')
    expect([...entries].map((entry) => entry.textContent)).toEqual([
      'Comité des fêtes',
      'Maison des associations',
    ])
    expect(entries[0]).toHaveFocus()
    expect(onPick).not.toHaveBeenCalled()
    entries[1].click()
    expect(onPick).toHaveBeenCalledWith('mda')
    expect(map.getContainer().querySelector('ul')).toBeNull()
  })

  it('gives the focus back to the avatar when its list closes without a pick', () => {
    const map = fakeMap()
    render(map, [seat('mda', 4.84, 45.76), seat('cdf', 4.84, 45.76)], vi.fn())
    const [group] = live()

    group.element.click()
    const list = map.getContainer().querySelector('ul')!
    list.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    )
    expect(map.getContainer().querySelector('ul')).toBeNull()
    expect(group.element).toHaveFocus()
  })

  it('tells that the avatar of stacked seats has its list open', () => {
    const map = fakeMap()
    render(map, [seat('mda', 4.84, 45.76), seat('cdf', 4.84, 45.76)], vi.fn())
    const [group] = live()
    expect(group.element).toHaveAttribute('aria-expanded', 'false')

    group.element.click()
    expect(group.element).toHaveAttribute('aria-expanded', 'true')

    // Escape from the close button of the popup, not only from the list.
    const close = map
      .getContainer()
      .querySelector<HTMLButtonElement>('button[aria-label="Close the list"]')!
    close.focus()
    close.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    )
    expect(map.getContainer().querySelector('ul')).toBeNull()
    expect(group.element).toHaveAttribute('aria-expanded', 'false')
    expect(group.element).toHaveFocus()
  })

  it('regroups the seats at each zoom, keeping the markers of groups left as they were', () => {
    const map = fakeMap()
    // 0.2° apart: 20 px at this zoom (stacked), 200 px once zoomed in.
    render(map, [seat('a', 4.0, 45.0), seat('b', 4.2, 45.0), seat('c', 6, 45)])
    expect(live().map((marker) => marker.element.dataset.count)).toEqual([
      '2',
      '1',
    ])
    const [, c] = live()

    map.scale = 1000
    map.fire('zoomend')
    expect(live().map((marker) => marker.element.dataset.count)).toEqual([
      '1',
      '1',
      '1',
    ])
    // The lone seat kept its marker (and so the focus, were it there).
    expect(live()).toContain(c)
    expect(lastData(map).features.map((f) => f.properties.id)).toEqual([
      'a',
      'b',
      'c',
    ])

    map.scale = 100
    map.fire('zoomend')
    expect(live().map((marker) => marker.element.dataset.count)).toEqual([
      '1',
      '2',
    ])
  })

  it('closes the list of a group that a zoom takes apart', () => {
    const map = fakeMap()
    render(map, [seat('a', 4.0, 45.0), seat('b', 4.2, 45.0)], vi.fn())
    live()[0].element.click()
    expect(map.getContainer().querySelector('ul')).not.toBeNull()

    map.scale = 1000
    map.fire('zoomend')
    expect(map.getContainer().querySelector('ul')).toBeNull()
  })

  it('keeps the seats after the markers of the results, so the results come first on Tab', async () => {
    const map = fakeMap()
    render(map, [seat('lvc', 4.84, 45.76), seat('qcr', 5.84, 45.76)], vi.fn())
    const [lvc, qcr] = live()
    lvc.element.focus()

    // The results arrive later, appended by the engine after the seats.
    const pin = document.createElement('button')
    pin.className = 'search-map-pin'
    map.canvasContainer.append(pin)
    await settled()

    // The focused seat stays put (moving it would blur it); the other goes after the pin.
    expect([...map.canvasContainer.children]).toEqual([
      lvc.element,
      pin,
      qcr.element,
    ])
    expect(lvc.element).toHaveFocus()

    lvc.element.blur()
    const cluster = document.createElement('button')
    cluster.className = 'search-map-cluster'
    map.canvasContainer.append(cluster)
    await settled()
    expect([...map.canvasContainer.children]).toEqual([
      pin,
      cluster,
      lvc.element,
      qcr.element,
    ])
  })

  it('follows the seats, and takes everything away with it', () => {
    const map = fakeMap()
    const { rerender, unmount } = render(map, [seat('lvc', 4.84, 45.76)])

    rerender({ seats: [seat('lvc', 4.84, 45.76), seat('qcr', 5.84, 45.76)] })
    expect(lastData(map).features.map((f) => f.properties.id)).toEqual([
      'lvc',
      'qcr',
    ])
    // The first marker was rebuilt with the new set.
    expect(markers.added[0].removed).toBe(true)
    expect(live()).toHaveLength(2)

    unmount()
    expect(markers.added.every((marker) => marker.removed)).toBe(true)
    expect(map.off).toHaveBeenCalledWith('zoomend', expect.any(Function))
    expect(map.layers).toHaveLength(0)
    expect(map.sources.has(SEATS_SOURCE)).toBe(false)
    expect(map.images.has(SEAT_SLOT_IMAGE)).toBe(false)
  })

  it('leaves a map already gone alone', () => {
    const map = fakeMap()
    const { unmount } = render(map, [seat('lvc', 4.84, 45.76)])

    map.remove()
    unmount()
    expect(map.removeLayer).not.toHaveBeenCalled()
    expect(map.removeSource).not.toHaveBeenCalled()
  })
})
