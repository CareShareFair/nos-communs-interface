import { describe, expect, it } from 'vitest'

import { PIN_CARD_MIN_ZOOM, pinDensityAt, watchPinDensity } from '../pinDensity'

type Listener = () => void

/** A map that only zooms: its container and the `zoom` event. */
const fakeMap = (zoom: number) => {
  const container = document.createElement('div')
  const listeners = new Set<Listener>()
  const map = {
    zoom,
    getZoom: () => map.zoom,
    getContainer: () => container,
    on: (_event: string, listener: Listener) => {
      listeners.add(listener)

      return map
    },
    off: (_event: string, listener: Listener) => {
      listeners.delete(listener)

      return map
    },
    zoomTo: (next: number) => {
      map.zoom = next
      listeners.forEach((listener) => listener())
    },
    listeners,
  }

  return { map, container }
}

describe('pinDensityAt', () => {
  it('shows the cards from a town zoom, the thumbnails alone further out', () => {
    expect(pinDensityAt(PIN_CARD_MIN_ZOOM)).toBe('cards')
    expect(pinDensityAt(PIN_CARD_MIN_ZOOM + 5)).toBe('cards')
    expect(pinDensityAt(PIN_CARD_MIN_ZOOM - 0.1)).toBe('compact')
    expect(pinDensityAt(5)).toBe('compact')
  })
})

describe('watchPinDensity', () => {
  it('writes the density of the zoom on the container, now and on each zoom', () => {
    const { map, container } = fakeMap(8)
    const unwatch = watchPinDensity(map as never)

    expect(container.dataset.pins).toBe('compact')
    map.zoomTo(13)
    expect(container.dataset.pins).toBe('cards')
    map.zoomTo(10.9)
    expect(container.dataset.pins).toBe('compact')

    unwatch()
    expect(map.listeners.size).toBe(0)
    expect(container.dataset.pins).toBeUndefined()
  })

  it('writes the attribute once across the frames of a zoom within one density', () => {
    const { map, container } = fakeMap(8)
    const observer = new MutationObserver(() => {})
    observer.observe(container, { attributes: true })
    const unwatch = watchPinDensity(map as never)

    for (const zoom of [8.2, 8.4, 9, 10, 10.9]) {
      map.zoomTo(zoom)
    }
    expect(observer.takeRecords()).toHaveLength(1)

    map.zoomTo(11)
    map.zoomTo(12)
    expect(observer.takeRecords()).toHaveLength(1)
    expect(container.dataset.pins).toBe('cards')

    unwatch()
    observer.disconnect()
  })
})
