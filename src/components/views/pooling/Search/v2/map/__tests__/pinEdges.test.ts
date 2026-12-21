import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  applyPinEdge,
  currentPinReach,
  PIN_REACH,
  pinEdgeAt,
  placePinEdges,
} from '../pinEdges'
import { CLUSTER_CLASS, PIN_CLASS } from '../pinElements'

const element = (className: string) => {
  const node = document.createElement('button')
  node.className = className

  return node
}

/** Attribute writes on `node` made so far (pending records, read synchronously). */
const attributeWrites = (node: HTMLElement) => {
  const observer = new MutationObserver(() => {})
  observer.observe(node, { attributes: true })

  return () => {
    const count = observer.takeRecords().length
    observer.disconnect()

    return count
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('pinEdgeAt', () => {
  it('names the side a point is too close to, none in the middle', () => {
    expect(pinEdgeAt(10, 600, 104)).toBe('left')
    expect(pinEdgeAt(103.9, 600, 104)).toBe('left')
    expect(pinEdgeAt(104, 600, 104)).toBe(null)
    expect(pinEdgeAt(300, 600, 104)).toBe(null)
    expect(pinEdgeAt(496, 600, 104)).toBe(null)
    expect(pinEdgeAt(496.1, 600, 104)).toBe('right')
    expect(pinEdgeAt(599, 600, 104)).toBe('right')
  })

  it('favours the left on a map narrower than two reaches', () => {
    expect(pinEdgeAt(50, 120, 104)).toBe('left')
    expect(pinEdgeAt(110, 120, 104)).toBe('right')
  })
})

describe('applyPinEdge', () => {
  it('writes the side, removes it in the middle, and never rewrites the same value', () => {
    const pin = element(PIN_CLASS)
    const writes = attributeWrites(pin)

    applyPinEdge(pin, 'left')
    expect(pin.dataset.edge).toBe('left')
    applyPinEdge(pin, 'left')
    applyPinEdge(pin, 'left')
    expect(writes()).toBe(1)

    const more = attributeWrites(pin)
    applyPinEdge(pin, null)
    expect(pin.dataset.edge).toBeUndefined()
    applyPinEdge(pin, null)
    expect(more()).toBe(1)
  })
})

describe('currentPinReach', () => {
  it('is half the widest card of the screen', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    expect(currentPinReach()).toBe(PIN_REACH.md)
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(currentPinReach()).toBe(PIN_REACH.base)
  })
})

describe('placePinEdges', () => {
  it('marks the pins near a side from their projected position, and leaves the groups alone', () => {
    const container = document.createElement('div')
    Object.defineProperty(container, 'clientWidth', { value: 500 })
    const map = {
      getContainer: () => container,
      project: ({ lng }: { lng: number; lat: number }) => ({ x: lng, y: 0 }),
    }
    const marker = (className: string, x: number) => ({
      getElement: () => element(className),
      getLngLat: () => ({ lng: x, lat: 0 }),
      element: null as HTMLElement | null,
    })
    const left = marker(PIN_CLASS, 30)
    const middle = marker(PIN_CLASS, 250)
    const right = marker(PIN_CLASS, 480)
    const cluster = marker(CLUSTER_CLASS, 10)
    const markers = [left, middle, right, cluster].map((item) => {
      const node = item.getElement()

      return { ...item, element: node, getElement: () => node }
    })

    placePinEdges(map as never, markers, 72)

    expect(markers.map(({ element: node }) => node.dataset.edge)).toEqual([
      'left',
      undefined,
      'right',
      undefined,
    ])
  })
})
