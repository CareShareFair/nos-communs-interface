import { afterEach, describe, expect, it, vi } from 'vitest'

import { clusterMarkerElement } from '../clusterMarker'
import type { ResultPinProperties } from '../hitsToGeoJson'
import { CLUSTER_CLASS, pinElement } from '../pinElements'
import {
  applyPointedAll,
  POINTING_ATTRIBUTE,
  releasePointing,
} from '../pointedMarkers'
import { createHoverStore, type HoverStore } from '../useHoverSync'

// The engine reads a cluster as MapLibre does: straight from the source.
vi.mock('@/config/map/engine', () => ({
  mapEngine: () => ({
    clusterLeaves: (
      source: {
        getClusterLeaves: (...args: number[]) => Promise<GeoJSON.Feature[]>
      },
      ...args: number[]
    ) => source.getClusterLeaves(...args),
  }),
}))

const pinOf = (slug: string, store: HoverStore) => {
  const element = pinElement(
    { slug, shortName: slug, ariaLabel: slug } as ResultPinProperties,
    () => {},
    {
      enter: () => store.enter(slug, 'map'),
      leave: () => store.leave(slug),
    }
  )
  document.body.append(element)

  return element
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('releasePointing', () => {
  it('stops pointing at the result of a focused pin leaving the map', () => {
    const store = createHoverStore()
    const pin = pinOf('barnum', store)
    pin.focus()
    expect(store.get()).toEqual({ slug: 'barnum', source: 'map' })

    // Merged into a group: the element is removed and gets no blur or mouseleave.
    releasePointing(pin, store)
    pin.remove()

    expect(store.get()).toEqual({ slug: null, source: null })
  })

  it('keeps the pointing of another pin of the same result', () => {
    const store = createHoverStore()
    const leaving = pinOf('barnum', store)
    const pointed = pinOf('barnum', store)
    pointed.focus()

    releasePointing(leaving, store)

    expect(store.get()).toEqual({ slug: 'barnum', source: 'map' })
  })

  it('keeps a result pointed at from its row', () => {
    const store = createHoverStore()
    const pin = pinOf('barnum', store)
    store.enter('barnum', 'list')
    pin.focus()
    store.enter('barnum', 'list')

    releasePointing(pin, store)

    expect(store.get()).toEqual({ slug: 'barnum', source: 'list' })
  })

  it('leaves the groups and a page without store alone', () => {
    const store = createHoverStore()
    store.enter('barnum', 'map')
    const cluster = document.createElement('button')
    document.body.append(cluster)
    cluster.focus()

    releasePointing(cluster, store)
    releasePointing(cluster, null)

    expect(store.get().slug).toBe('barnum')
  })
})

describe('applyPointedAll', () => {
  const pins = (store: HoverStore) => [
    pinOf('chaise', store),
    pinOf('chaise', store),
    pinOf('sono', store),
  ]

  it('points at every pin of the material, one per pickup place, and sets the others aside', () => {
    const store = createHoverStore()
    const container = document.createElement('div')
    const [first, second, other] = pins(store)

    applyPointedAll(container, [first, second, other], 'chaise')

    expect([first, second, other].map((pin) => pin.dataset.pointed)).toEqual([
      'true',
      'true',
      'false',
    ])
    expect(container.dataset[POINTING_ATTRIBUTE]).toBe('true')

    applyPointedAll(container, [first, second, other], null)
    expect(first.dataset.pointed).toBe('false')
    expect(container.dataset[POINTING_ATTRIBUTE]).toBe('false')
  })

  it('sets nothing aside for a result without a marker on the map', () => {
    const store = createHoverStore()
    const container = document.createElement('div')

    applyPointedAll(container, pins(store), 'no-position')

    expect(container.dataset[POINTING_ATTRIBUTE]).toBe('false')
  })

  it('points at a group holding one of its pins', () => {
    const container = document.createElement('div')
    const cluster = document.createElement('button')
    cluster.className = CLUSTER_CLASS
    cluster.dataset.slugs = 'chaise chaise sono'

    applyPointedAll(container, [cluster], 'chaise')

    expect(cluster.dataset.pointed).toBe('true')
    expect(container.dataset[POINTING_ATTRIBUTE]).toBe('true')
  })
})

describe('clusterMarkerElement', () => {
  const leaves = (...slugs: string[]) => ({
    getClusterLeaves: () =>
      Promise.resolve(
        slugs.map((slug) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [0, 0] },
          properties: { slug },
        }))
      ),
  })
  const label = (count: number) =>
    `${count} résultat${count > 1 ? 's' : ''} ici`

  it('counts a material with a pin at two places in it once, in its text and its name', async () => {
    const onLoaded = vi.fn()
    const element = clusterMarkerElement({
      source: leaves('chaise', 'chaise') as never,
      clusterId: 1,
      count: 2,
      label,
      onClick: () => {},
      currentSlug: () => 'chaise',
      onLoaded,
    })
    await Promise.resolve()

    expect(element.textContent).toBe('1')
    expect(element.getAttribute('aria-label')).toBe('1 résultat ici')
    expect(element.dataset.pointed).toBe('true')
    expect(onLoaded).toHaveBeenCalledOnce()
  })

  it('keeps the count of its pins when each is another result', async () => {
    const element = clusterMarkerElement({
      source: leaves('chaise', 'sono') as never,
      clusterId: 1,
      count: 2,
      label,
      onClick: () => {},
      currentSlug: () => null,
      onLoaded: () => {},
    })
    await Promise.resolve()

    expect(element.textContent).toBe('2')
    expect(element.getAttribute('aria-label')).toBe('2 résultats ici')
  })

  it('reads every pin of the group, however many', async () => {
    const getClusterLeaves = vi.fn(() => Promise.resolve([]))
    clusterMarkerElement({
      source: { getClusterLeaves } as never,
      clusterId: 7,
      count: 140,
      label,
      onClick: () => {},
      currentSlug: () => null,
      onLoaded: () => {},
    })

    expect(getClusterLeaves).toHaveBeenCalledWith(7, 140, 0)
  })

  it('keeps the count of its pins when only part of them is read', async () => {
    const element = clusterMarkerElement({
      source: leaves('chaise', 'chaise', 'sono') as never,
      clusterId: 1,
      count: 140,
      label,
      onClick: () => {},
      currentSlug: () => null,
      onLoaded: () => {},
    })
    await Promise.resolve()

    expect(element.textContent).toBe('140')
    expect(element.getAttribute('aria-label')).toBe('140 résultats ici')
  })
})
