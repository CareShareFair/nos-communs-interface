import { afterEach, describe, expect, it } from 'vitest'

import type { CircleSeat } from '../circleSeats'
import {
  readMapColors,
  SEAT_LABEL_LAYER,
  SEAT_LABEL_MIN_ZOOM,
  SEAT_SIZE,
  SEAT_SLOT_IMAGE,
  SEAT_SLOT_LAYER,
  seatLabelLayer,
  SEATS_SOURCE,
  seatSlotImage,
  seatSlotLayer,
  seatsToGeoJson,
  styleTextFont,
} from '../seatLayers'

const seat = (id: string, name: string): CircleSeat => ({
  id,
  slug: id,
  name,
  lng: 4.84,
  lat: 45.76,
  logoUrl: null,
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('seatsToGeoJson', () => {
  it('makes a point of each group of seats, named', () => {
    const collection = seatsToGeoJson([
      { key: 'lvc', seats: [seat('lvc', 'LVC')], lng: 4.84, lat: 45.76 },
      {
        key: 'qcr|mda',
        seats: [seat('qcr', 'QCR'), seat('mda', 'MDA')],
        lng: 4.84,
        lat: 45.76,
      },
    ])

    expect(collection.features).toEqual([
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.84, 45.76] },
        properties: { id: 'lvc', name: 'LVC', count: 1 },
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.84, 45.76] },
        properties: { id: 'qcr|mda', name: 'QCR +1', count: 2 },
      },
    ])
  })
})

describe('seatSlotImage', () => {
  it('is a transparent square the size of an avatar', () => {
    const image = seatSlotImage()

    expect(image.width).toBe(SEAT_SIZE)
    expect(image.height).toBe(SEAT_SIZE)
    expect(image.data).toHaveLength(SEAT_SIZE * SEAT_SIZE * 4)
    expect(image.data.every((byte) => byte === 0)).toBe(true)
  })
})

describe('styleTextFont', () => {
  it('reads the font stack most labels of the style use', () => {
    const symbol = (id: string, font: string[]) => ({
      id,
      type: 'symbol',
      layout: { 'text-font': font },
    })
    const map = {
      getStyle: () => ({
        layers: [
          { id: 'water', type: 'fill' },
          symbol('waterway', ['Open Sans Italic']),
          symbol('place-town', ['Open Sans Bold', 'Arial Unicode MS Bold']),
          symbol('place-village', ['Open Sans Bold', 'Arial Unicode MS Bold']),
        ],
      }),
    }

    expect(styleTextFont(map as never)).toEqual([
      'Open Sans Bold',
      'Arial Unicode MS Bold',
    ])
  })

  it('falls back to the font of the default style', () => {
    const expression = {
      getStyle: () => ({
        layers: [
          {
            id: 'place',
            type: 'symbol',
            layout: { 'text-font': ['step', ['zoom'], ['literal', ['A']]] },
          },
        ],
      }),
    }

    expect(styleTextFont(expression as never)).toEqual(['Noto Sans Regular'])
    expect(styleTextFont({ getStyle: () => undefined } as never)).toEqual([
      'Noto Sans Regular',
    ])
  })
})

describe('readMapColors', () => {
  it('leaves a colour out when its token does not resolve to one the engine reads', () => {
    const element = document.createElement('div')
    document.body.append(element)

    // jsdom resolves no custom property: the engine then keeps its defaults.
    expect(readMapColors(element)).toEqual({})
  })

  it('reads the colours of the theme in force on the map', () => {
    const element = document.createElement('div')
    element.style.setProperty('--chakra-colors-fg', 'rgb(10, 20, 30)')
    element.style.setProperty('--chakra-colors-bg-panel', '#ffffff')
    document.body.append(element)
    const original = window.getComputedStyle
    // jsdom does not substitute `var()`: resolve the probe's colour by hand.
    window.getComputedStyle = ((target: Element) => {
      const declared = (target as HTMLElement).style.color
      const token = /^var\((--[\w-]+)\)$/.exec(declared)?.[1]
      const style = original(target)

      return token
        ? ({ ...style, color: element.style.getPropertyValue(token) } as never)
        : style
    }) as typeof window.getComputedStyle
    try {
      expect(readMapColors(element)).toEqual({
        text: 'rgb(10, 20, 30)',
        halo: '#ffffff',
      })
      // The probe leaves nothing behind.
      expect(element.childNodes).toHaveLength(0)
    } finally {
      window.getComputedStyle = original
    }
  })
})

describe('the layers of the seats', () => {
  it('claims the room of each avatar without drawing anything', () => {
    const layer = seatSlotLayer()

    expect(layer).toMatchObject({
      id: SEAT_SLOT_LAYER,
      type: 'symbol',
      source: SEATS_SOURCE,
      layout: {
        'icon-image': SEAT_SLOT_IMAGE,
        'icon-allow-overlap': true,
        'icon-ignore-placement': false,
      },
      paint: { 'icon-opacity': 0 },
    })
  })

  it('names a seat only where there is room, from a regional zoom', () => {
    const layer = seatLabelLayer(['DIN Pro Medium'], {
      text: 'rgb(1, 2, 3)',
      halo: 'rgb(255, 255, 255)',
    })

    expect(layer.id).toBe(SEAT_LABEL_LAYER)
    expect(layer.minzoom).toBe(SEAT_LABEL_MIN_ZOOM)
    expect(layer.layout).toMatchObject({
      'text-field': ['get', 'name'],
      'text-font': ['DIN Pro Medium'],
      'text-size': 12,
      'text-allow-overlap': false,
      'text-ignore-placement': false,
      'text-optional': true,
      'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
    })
    expect(layer.layout?.['symbol-sort-key']).toBeDefined()
    expect(layer.paint).toMatchObject({
      'text-color': 'rgb(1, 2, 3)',
      'text-halo-color': 'rgb(255, 255, 255)',
    })
  })

  it('keeps the defaults of the engine for a colour it has not', () => {
    const layer = seatLabelLayer(['DIN Pro Medium'], {})

    expect(layer.paint).not.toHaveProperty('text-color')
    expect(layer.paint).not.toHaveProperty('text-halo-color')
  })
})
