import { act, screen, within } from '@testing-library/react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SEAT_CLASS } from '@/components/molecules/Map/seats/seatElement'
import { render } from '@/test-utils'

import type { PinCardInfo, SeatCardInfo } from '../hoverCardData'
import { CLOSE_GRACE, OPEN_DELAY } from '../hoverIntent'
import { MapHoverCard, MORPH_DURATION } from '../MapHoverCard'
import { PIN_CLASS, PIN_NAME_CLASS, PIN_THUMB_CLASS } from '../pinElements'
import { createHoverStore } from '../useHoverSync'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}))

let reducedMotion = false
const matchMedia = (query: string) => ({
  matches: reducedMotion && query.includes('reduce'),
  media: query,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
})

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect

const pinInfo: PinCardInfo = {
  slug: 'chair',
  name: 'Chaise pliante en bois massif',
  picture: null,
  priceLabel: 'Gratuit',
  owner: 'Repair café · Nantes',
  via: null,
  availableLabel: '12 disponibles',
  availableTone: 'success',
  distanceLabel: '2 km',
  places: [],
}
const seatInfo: SeatCardInfo = {
  slug: 'repair',
  name: 'Repair café',
  logoUrl: null,
  city: 'Nantes',
  resultCount: 3,
}

const fakeMap = () => {
  const handlers = new Map<string, () => void>()

  return {
    on: vi.fn((type: string, handler: () => void) =>
      handlers.set(type, handler)
    ),
    off: vi.fn(),
    fire: (type: string) => handlers.get(type)?.(),
  }
}

const pointer = (type: string, target: Element) => {
  const event = new MouseEvent(type, { bubbles: true })
  Object.defineProperty(event, 'pointerType', { value: 'mouse' })
  act(() => {
    target.dispatchEvent(event)
  })
}
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('MapHoverCard', () => {
  let region: HTMLElement
  let pin: HTMLButtonElement
  let seat: HTMLButtonElement
  let map: ReturnType<typeof fakeMap>
  const onPin = vi.fn()
  const hover = createHoverStore()

  const marker = (className: string, slug: string, box: DOMRect) => {
    const element = document.createElement('button')
    element.className = className
    element.dataset.slug = slug
    element.getBoundingClientRect = () => box
    region.append(element)

    return element
  }

  beforeEach(() => {
    vi.useFakeTimers()
    reducedMotion = false
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: matchMedia,
    })
    region = document.createElement('div')
    region.getBoundingClientRect = () => rect(0, 0, 800, 600)
    Object.defineProperty(region, 'clientWidth', { value: 800 })
    Object.defineProperty(region, 'clientHeight', { value: 600 })
    document.body.append(region)
    pin = marker(PIN_CLASS, 'chair', rect(380, 300, 150, 52))
    pin.dataset.pinId = 'chair:0'
    const thumb = document.createElement('span')
    thumb.className = PIN_THUMB_CLASS
    thumb.getBoundingClientRect = () => rect(385, 305, 42, 42)
    const name = document.createElement('span')
    name.className = PIN_NAME_CLASS
    name.textContent = 'Chaise pliante…'
    name.getBoundingClientRect = () => rect(435, 310, 80, 20)
    pin.append(thumb, name)
    pin.addEventListener('click', onPin)
    seat = marker(SEAT_CLASS, 'repair', rect(100, 100, 28, 28))
    map = fakeMap()
    onPin.mockReset()
  })

  afterEach(() => {
    region.remove()
    vi.useRealTimers()
  })

  const renderCard = () => {
    const container = document.createElement('div')
    region.append(container)

    return render(
      <MapHoverCard
        region={region}
        map={map as unknown as MapLibreMap}
        data={{
          pins: new Map([
            ['chair', pinInfo],
            ['drill', { ...pinInfo, slug: 'drill', name: 'Perceuse' }],
          ]),
          seats: new Map([['repair', seatInfo]]),
        }}
        hover={hover}
      />,
      { container }
    )
  }
  const card = () => screen.queryByTestId('search-map-hover-card')

  it('grows a pin into a larger card once the pointer rests on it', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY - 1)
    expect(card()).toBeNull()

    wait(1)
    expect(card()).toHaveAttribute('data-phase', 'open')
    expect(card()).toHaveAttribute('aria-hidden', 'true')
    expect(card()).toHaveTextContent('Chaise pliante en bois massif')
    expect(card()).toHaveTextContent('Repair café · Nantes')
    expect(card()).toHaveTextContent('Gratuit')
    expect(card()).toHaveTextContent('12 disponibles')
    expect(card()).toHaveTextContent('2 km')
    // Centred on the pin, morphing from its box.
    expect(card()?.style.width).toBe('264px')
    expect(card()?.style.left).toBe(`${380 + 75 - 132}px`)
    expect(card()?.style.transition).toContain(`width ${MORPH_DURATION}ms`)
  })

  it('folds back to the pin once the pointer leaves the card', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    pointer('pointerover', card() as HTMLElement)
    wait(CLOSE_GRACE * 2)
    expect(card()).toHaveAttribute('data-phase', 'open')

    pointer('pointerover', region)
    wait(CLOSE_GRACE)
    expect(card()).toHaveAttribute('data-phase', 'closing')
    // Back to the pin's own box while folding.
    expect(card()?.style.width).toBe('150px')
    wait(MORPH_DURATION)
    expect(card()).toBeNull()
  })

  it('folds onto where the pin is when folding starts, then hands over to it', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    // Unpointed, the pin refolds to its round thumbnail at a low zoom.
    pin.getBoundingClientRect = () => rect(430, 305, 42, 42)

    pointer('pointerover', region)
    wait(CLOSE_GRACE)
    expect(card()).toHaveAttribute('data-phase', 'closing')
    expect(card()?.style.left).toBe('430px')
    expect(card()?.style.width).toBe('42px')
    expect(card()?.style.borderRadius).toBe('21px')
    // Fades out over the last third, the pin under it taking over in place.
    expect(card()?.style.opacity).toBe('0')
    expect(card()?.style.transition).toContain(
      `opacity ${MORPH_DURATION / 3}ms linear ${(2 * MORPH_DURATION) / 3}ms`
    )
    wait(MORPH_DURATION)
    expect(card()).toBeNull()
  })

  it('shows the short name of the pin again while folding', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    const name = () =>
      within(card() as HTMLElement).getByText('Chaise pliante…')
    expect(name().style.opacity).toBe('0')

    pointer('pointerover', region)
    wait(CLOSE_GRACE)
    expect(name().style.opacity).toBe('1')
  })

  it('grows the next pin from that pin, not from the previous card', () => {
    const other = marker(PIN_CLASS, 'drill', rect(40, 60, 120, 52))
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    const first = card()

    // Straight from one pin to the other: the first folds, the other opens.
    pointer('pointerover', other)
    wait(OPEN_DELAY)
    expect(card()).not.toBe(first)
    expect(card()).toHaveAttribute('data-phase', 'open')
    expect(card()).toHaveTextContent('Perceuse')
    // Centred on the other pin.
    expect(card()?.style.left).toBe('8px')
  })

  it('folds on Escape', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    act(() => {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
    })
    wait(MORPH_DURATION)

    expect(card()).toBeNull()
  })

  it('appears and goes without morphing for reduced motion', () => {
    reducedMotion = true
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    expect(card()).toHaveAttribute('data-phase', 'open')

    pointer('pointerover', region)
    wait(CLOSE_GRACE)
    expect(card()).toBeNull()
  })

  it('does what the pin does on a click', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    act(() => {
      card()?.click()
    })

    expect(onPin).toHaveBeenCalledTimes(1)
    expect(card()).toBeNull()
  })

  it('keeps the row of the pin framed while the pointer is on the card', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    act(() => {
      card()?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    })
    expect(hover.get()).toEqual({ slug: 'chair', source: 'map' })

    act(() => {
      card()?.dispatchEvent(new MouseEvent('mouseleave'))
    })
    expect(hover.get().slug).toBeNull()
  })

  it('folds at once when the map moves', () => {
    renderCard()
    pointer('pointerover', pin)
    wait(OPEN_DELAY)
    act(() => map.fire('movestart'))

    expect(card()).toBeNull()
  })

  it('grows the seat of a community into its card', () => {
    renderCard()
    pointer('pointerover', seat)
    wait(OPEN_DELAY)

    expect(card()).toHaveAttribute('data-kind', 'seat')
    expect(card()).toHaveTextContent('Repair café')
    expect(card()).toHaveTextContent('Nantes')
    expect(card()).toHaveTextContent(
      'pooling.search.v2.map.card.seatResults:{"count":3}'
    )
    expect(card()).toHaveTextContent('pooling.search.v2.map.card.seatOpen')
  })
})
