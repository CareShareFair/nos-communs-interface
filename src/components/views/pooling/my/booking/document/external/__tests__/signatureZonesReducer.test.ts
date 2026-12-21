import { describe, expect, it } from 'vitest'

import {
  createSignatureZonesState,
  type SignatureZonesAction,
  signatureZonesReducer,
  type SignatureZonesState,
} from '../signatureZonesReducer'
import {
  type Rect,
  requiredZoneIds,
  type Zones,
  zonesToLayout,
} from '../signatureZonesUtils'

const ALL = requiredZoneIds({ owner: true, borrower: true })
const BORROWER_ONLY = requiredZoneIds({ owner: false, borrower: true })

const rect = (overrides: Partial<Rect> = {}): Rect => ({
  page: 1,
  x: 10,
  y: 70,
  w: 35,
  h: 4,
  ...overrides,
})

const run = (state: SignatureZonesState, ...actions: SignatureZonesAction[]) =>
  actions.reduce(signatureZonesReducer, state)

const initial = (
  overrides: Partial<Parameters<typeof createSignatureZonesState>[0]> = {}
) => createSignatureZonesState({ required: ALL, numPages: 3, ...overrides })

describe('createSignatureZonesState', () => {
  it('starts on page 1 with the first required zone active', () => {
    expect(initial()).toEqual({
      zones: {},
      active: 'owner:0:text',
      page: 1,
      numPages: 3,
      required: ALL,
      touched: false,
    })
  })

  it('activates the first zone of the only party left to sign', () => {
    expect(initial({ required: BORROWER_ONLY }).active).toBe('borrower:text')
  })

  it('has no active zone when nothing is required', () => {
    expect(initial({ required: [] }).active).toBeNull()
  })
})

describe('select', () => {
  it('activates a required zone', () => {
    expect(
      run(initial(), { type: 'select', id: 'borrower:signature' }).active
    ).toBe('borrower:signature')
  })

  it('clears the active zone', () => {
    expect(run(initial(), { type: 'select', id: null }).active).toBeNull()
  })

  it('ignores a zone that is not required', () => {
    const state = initial({ required: BORROWER_ONLY })
    expect(run(state, { type: 'select', id: 'owner:0:text' })).toBe(state)
  })
})

describe('placeAt', () => {
  it('places the active zone centred on the point of the current page', () => {
    const state = run(
      initial(),
      { type: 'setPage', page: 2 },
      { type: 'placeAt', point: { x: 50, y: 50 } }
    )
    expect(state.zones['owner:0:text']).toEqual({
      page: 2,
      x: 32.5,
      y: 48,
      w: 35,
      h: 4,
    })
    expect(state.touched).toBe(true)
  })

  it('uses the signature size for a signature zone', () => {
    const state = run(
      initial(),
      { type: 'select', id: 'owner:0:signature' },
      { type: 'placeAt', point: { x: 50, y: 50 } }
    )
    expect(state.zones['owner:0:signature']).toEqual({
      page: 1,
      x: 32.5,
      y: 45.5,
      w: 35,
      h: 9,
    })
  })

  it('advances to the next unplaced required zone after each placement', () => {
    const point = { x: 50, y: 50 }
    let state = initial()
    const actives = []
    for (let i = 0; i < 4; i++) {
      state = run(state, { type: 'placeAt', point })
      actives.push(state.active)
    }
    expect(actives).toEqual([
      'owner:0:signature',
      'borrower:text',
      'borrower:signature',
      null,
    ])
  })

  it('skips zones already placed and wraps around', () => {
    const state = run(
      initial(),
      { type: 'select', id: 'borrower:signature' },
      { type: 'placeAt', point: { x: 50, y: 50 } }
    )
    expect(state.active).toBe('owner:0:text')

    const next = run(
      state,
      { type: 'select', id: 'borrower:text' },
      { type: 'placeAt', point: { x: 50, y: 20 } }
    )
    expect(next.active).toBe('owner:0:text')
  })

  it('keeps the size of a zone the user resized when placing it again', () => {
    const state = run(
      initial(),
      { type: 'placeAt', point: { x: 50, y: 50 } },
      { type: 'resize', id: 'owner:0:text', dw: -15, dh: 2 },
      { type: 'select', id: 'owner:0:text' },
      { type: 'setPage', page: 3 },
      { type: 'placeAt', point: { x: 50, y: 50 } }
    )
    expect(state.zones['owner:0:text']).toEqual({
      page: 3,
      x: 40,
      y: 47,
      w: 20,
      h: 6,
    })
  })

  it('does nothing without an active zone', () => {
    const state = run(initial(), { type: 'select', id: null })
    expect(run(state, { type: 'placeAt', point: { x: 50, y: 50 } })).toBe(state)
  })
})

describe('move and nudge', () => {
  const placed = run(initial(), { type: 'placeAt', point: { x: 50, y: 50 } })

  it('moves a zone to an absolute position, within the page', () => {
    const state = run(placed, {
      type: 'move',
      id: 'owner:0:text',
      x: 90,
      y: -5,
    })
    expect(state.zones['owner:0:text']).toEqual({
      page: 1,
      x: 65,
      y: 0,
      w: 35,
      h: 4,
    })
    expect(state.touched).toBe(true)
  })

  it('nudges a zone by a delta, within the page', () => {
    const once = run(placed, {
      type: 'nudge',
      id: 'owner:0:text',
      dx: 1,
      dy: -5,
    })
    expect(once.zones['owner:0:text']).toEqual({
      page: 1,
      x: 33.5,
      y: 43,
      w: 35,
      h: 4,
    })

    const far = run(placed, {
      type: 'nudge',
      id: 'owner:0:text',
      dx: 100,
      dy: 100,
    })
    expect(far.zones['owner:0:text']).toEqual({
      page: 1,
      x: 65,
      y: 96,
      w: 35,
      h: 4,
    })
  })

  it('ignores a zone that is not placed', () => {
    expect(run(placed, { type: 'move', id: 'borrower:text', x: 1, y: 1 })).toBe(
      placed
    )
    expect(
      run(placed, { type: 'nudge', id: 'borrower:text', dx: 1, dy: 1 })
    ).toBe(placed)
  })
})

describe('resize and resizeTo', () => {
  const placed = run(initial(), { type: 'placeAt', point: { x: 50, y: 50 } })

  it('resizes by a delta without going under the minimum size', () => {
    const state = run(placed, {
      type: 'resize',
      id: 'owner:0:text',
      dw: -100,
      dh: -100,
    })
    expect(state.zones['owner:0:text']).toEqual({
      page: 1,
      x: 32.5,
      y: 48,
      w: 5,
      h: 2,
    })
  })

  it('does not grow past the page edge, keeping the top-left corner', () => {
    const state = run(placed, {
      type: 'resize',
      id: 'owner:0:text',
      dw: 100,
      dh: 100,
    })
    expect(state.zones['owner:0:text']).toEqual({
      page: 1,
      x: 32.5,
      y: 48,
      w: 67.5,
      h: 52,
    })
  })

  it('resizes to an absolute size', () => {
    const state = run(placed, {
      type: 'resizeTo',
      id: 'owner:0:text',
      w: 20,
      h: 10,
    })
    expect(state.zones['owner:0:text']).toEqual({
      page: 1,
      x: 32.5,
      y: 48,
      w: 20,
      h: 10,
    })
  })

  it('ignores a zone that is not placed', () => {
    expect(
      run(placed, { type: 'resize', id: 'borrower:text', dw: 1, dh: 1 })
    ).toBe(placed)
  })
})

describe('setPage', () => {
  it('keeps the page within the document', () => {
    expect(run(initial(), { type: 'setPage', page: 3 }).page).toBe(3)
    expect(run(initial(), { type: 'setPage', page: 7 }).page).toBe(3)
    expect(run(initial(), { type: 'setPage', page: 0 }).page).toBe(1)
  })

  it('stays on page 1 while the page count is unknown', () => {
    expect(
      run(initial({ numPages: 0 }), { type: 'setPage', page: 4 }).page
    ).toBe(1)
  })

  it('does not count as a change to the zones', () => {
    expect(run(initial(), { type: 'setPage', page: 2 }).touched).toBe(false)
  })
})

describe('remove', () => {
  it('removes the zone and makes it the active one to place again', () => {
    const state = run(
      initial(),
      { type: 'placeAt', point: { x: 50, y: 50 } },
      { type: 'remove', id: 'owner:0:text' }
    )
    expect(state.zones['owner:0:text']).toBeUndefined()
    expect(state.active).toBe('owner:0:text')
    expect(state.touched).toBe(true)
  })

  it('ignores a zone that is not placed', () => {
    const state = initial()
    expect(run(state, { type: 'remove', id: 'borrower:text' })).toBe(state)
  })
})

describe('prefill', () => {
  const remembered: Zones = {
    'owner:0:text': rect(),
    'owner:0:signature': rect({ y: 76, h: 9 }),
    'borrower:text': rect({ x: 55 }),
    'borrower:signature': rect({ x: 55, y: 76, h: 9, page: 3 }),
  }
  const layout = zonesToLayout(remembered, ALL).layout

  it('places the remembered zones and leaves nothing active once complete', () => {
    const state = run(initial(), { type: 'prefill', layout })
    expect(state.zones).toEqual(remembered)
    expect(state.active).toBeNull()
    expect(state.touched).toBe(false)
  })

  it('does not overwrite a zone the user already placed', () => {
    const state = run(
      initial(),
      { type: 'placeAt', point: { x: 50, y: 50 } },
      { type: 'prefill', layout }
    )
    expect(state.zones['owner:0:text']).toEqual({
      page: 1,
      x: 32.5,
      y: 48,
      w: 35,
      h: 4,
    })
    expect(state.zones['owner:0:signature']).toEqual(
      remembered['owner:0:signature']
    )
  })

  it('only takes the zones of the parties left to sign', () => {
    const state = run(initial({ required: BORROWER_ONLY }), {
      type: 'prefill',
      layout,
    })
    expect(Object.keys(state.zones)).toEqual([
      'borrower:text',
      'borrower:signature',
    ])
  })

  it('skips zones beyond the last page and activates the first one missing', () => {
    const state = run(initial({ numPages: 2 }), { type: 'prefill', layout })
    expect(state.zones['borrower:signature']).toBeUndefined()
    expect(state.active).toBe('borrower:signature')
  })

  it('ignores a layout it cannot read', () => {
    const state = initial()
    expect(run(state, { type: 'prefill', layout: { boxes: {} } })).toBe(state)
    expect(run(state, { type: 'prefill', layout: null })).toBe(state)
  })
})

describe('setNumPages', () => {
  it('drops zones beyond the new last page and brings the page back in range', () => {
    const state = run(
      initial(),
      { type: 'setPage', page: 3 },
      { type: 'placeAt', point: { x: 50, y: 50 } },
      { type: 'setNumPages', numPages: 2 }
    )
    expect(state.numPages).toBe(2)
    expect(state.page).toBe(2)
    expect(state.zones).toEqual({})
    expect(state.active).toBe('owner:0:signature')
  })

  it('keeps the same state when the page count does not change', () => {
    // useSignatureZones dispatches it on every effect run: a new state would re-render forever.
    const state = run(initial(), { type: 'placeAt', point: { x: 50, y: 50 } })
    expect(
      signatureZonesReducer(state, {
        type: 'setNumPages',
        numPages: state.numPages,
      })
    ).toBe(state)
  })

  it('activates the first zone missing when none is active', () => {
    const state = run(
      initial(),
      { type: 'select', id: null },
      { type: 'setNumPages', numPages: 5 }
    )
    expect(state.active).toBe('owner:0:text')
  })
})

describe('the full flow', () => {
  it('ends with a complete layout the API accepts', () => {
    const state = run(
      initial({ numPages: 2 }),
      { type: 'placeAt', point: { x: 25, y: 80 } },
      { type: 'placeAt', point: { x: 25, y: 88 } },
      { type: 'setPage', page: 2 },
      { type: 'placeAt', point: { x: 75, y: 80 } },
      { type: 'placeAt', point: { x: 75, y: 88 } }
    )
    const { layout, complete } = zonesToLayout(state.zones, state.required)
    expect(complete).toBe(true)
    expect(layout.boxes.borrower?.signature).toEqual({
      page: 2,
      x: 57.5,
      y: 83.5,
      w: 35,
      h: 9,
    })
  })
})
