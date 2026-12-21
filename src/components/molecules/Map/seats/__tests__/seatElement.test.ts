import { afterEach, describe, expect, it, vi } from 'vitest'

import type { CircleSeat } from '../circleSeats'
import {
  SEAT_CLASS,
  seatCss,
  seatElement,
  seatListElement,
} from '../seatElement'
import type { SeatGroup } from '../seatGroups'

const lvc: CircleSeat = {
  id: '/circles/lvc',
  slug: 'lvc',
  name: 'lyon Vélo Club',
  lng: 4.84,
  lat: 45.76,
  logoUrl: null,
}
const qcr: CircleSeat = { ...lvc, id: '/circles/qcr', slug: 'qcr', name: 'QCR' }

/** A lone seat, or seats stacked at the place of the first. */
const group = (...seats: CircleSeat[]): SeatGroup => ({
  key: seats.map((seat) => seat.id).join('|'),
  seats,
  lng: seats[0].lng,
  lat: seats[0].lat,
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('seatElement', () => {
  it('is a small named button that scopes the search to its community', () => {
    const onPick = vi.fn()
    const element = seatElement(group(lvc), 'Seat of LVC: search in it', onPick)
    document.body.append(element)

    expect(element.tagName).toBe('BUTTON')
    expect(element).toHaveAttribute('type', 'button')
    // Said explicitly: the engine would otherwise make the marker an image.
    expect(element).toHaveAttribute('role', 'button')
    expect(element).toHaveClass(SEAT_CLASS)
    expect(element).toHaveAttribute('aria-label', 'Seat of LVC: search in it')
    // The tooltip of a pointer or a focus.
    expect(element).toHaveAttribute('title', 'Seat of LVC: search in it')
    expect(element.dataset.testid).toBe('map-seat')
    expect(element.dataset.slug).toBe('lvc')
    expect(element.dataset.count).toBe('1')
    expect(element).not.toHaveAttribute('aria-haspopup')
    expect(element).not.toHaveAttribute('aria-expanded')

    element.click()
    expect(onPick).toHaveBeenCalledWith(element)
  })

  it('wears a "+N" badge for stacked seats, under the face of the first, and announces a list', () => {
    const element = seatElement(
      group(lvc, qcr),
      'Seats of LVC and QCR',
      vi.fn()
    )

    expect(element.dataset.count).toBe('2')
    expect(element.dataset.slug).toBeUndefined()
    // A disclosure of a plain list (not a menu), collapsed until the list opens.
    expect(element).not.toHaveAttribute('aria-haspopup')
    expect(element).toHaveAttribute('aria-expanded', 'false')
    expect(element.querySelector('.map-seat-face')?.textContent).toBe('L')
    const badge = element.querySelector('.map-seat-count')
    // No text node: a "+1" missing from the button's name would fail "label in name".
    expect(badge?.textContent).toBe('')
    expect(badge).toHaveAttribute('data-more', '+1')
    expect(
      seatCss[`& .${SEAT_CLASS}`]['& .map-seat-count']['&::before']
    ).toEqual({ content: 'attr(data-more)' })
    expect(badge).toHaveAttribute('aria-hidden', 'true')
  })

  it('grows its face, not the marker the engine positions, on hover and focus', () => {
    // The rule reads the inner face: a transform on the marker itself would be overridden
    // by the engine's inline `translate(...)`.
    const hover = Object.entries(seatCss[`& .${SEAT_CLASS}`]).find(([key]) =>
      key.includes(':hover')
    )
    expect(hover?.[0]).toMatch(/:hover \.map-seat-face/)
    expect(hover?.[1]).toMatchObject({ transform: 'scale(1.15)' })
  })

  it('shows the initial of the community without a logo', () => {
    const element = seatElement(group(lvc), 'LVC', vi.fn())

    expect(element.querySelector('img')).toBeNull()
    expect(element.textContent).toBe('L')
    // Decorative: the button is named already.
    expect(element.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(element.firstElementChild).toHaveClass('map-seat-face')
  })

  it('shows the logo of the community, and its initial should the logo fail', () => {
    const element = seatElement(
      group({ ...lvc, logoUrl: 'https://cdn.test/lvc.png' }),
      'LVC',
      vi.fn()
    )

    const image = element.querySelector('img')
    expect(image).toHaveAttribute('src', 'https://cdn.test/lvc.png')
    expect(image).toHaveAttribute('alt', '')
    expect(element.textContent).toBe('L')

    image?.dispatchEvent(new Event('error'))
    expect(element.querySelector('img')).toBeNull()
    expect(element.textContent).toBe('L')
  })

  it('is a landmark hidden from assistive tech when nothing can be picked', () => {
    const element = seatElement(group(lvc), 'LVC')

    expect(element.tagName).toBe('DIV')
    expect(element).toHaveAttribute('aria-hidden', 'true')
    expect(element).toHaveAttribute('title', 'LVC')
  })

  it('keeps a press on it from dragging the map, and a click from reaching it', () => {
    const element = seatElement(group(lvc), 'LVC', vi.fn())
    const map = document.createElement('div')
    map.append(element)
    const reached = vi.fn()
    map.addEventListener('mousedown', reached)
    map.addEventListener('click', reached)

    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(reached).not.toHaveBeenCalled()
  })
})

describe('seatListElement', () => {
  it('lists the communities of stacked seats, each a named button that picks it', () => {
    const onPick = vi.fn()
    const list = seatListElement(
      [lvc, qcr],
      'Seats of LVC and QCR',
      (name) => `Seat of ${name}`,
      onPick
    )

    expect(list).toHaveAttribute('aria-label', 'Seats of LVC and QCR')
    const buttons = list.querySelectorAll('li > button')
    expect([...buttons].map((button) => button.textContent)).toEqual([
      'lyon Vélo Club',
      'QCR',
    ])
    expect(buttons[1]).toHaveAttribute('aria-label', 'Seat of QCR')
    expect(buttons[1]).toHaveAttribute('data-slug', 'qcr')
    ;(buttons[1] as HTMLButtonElement).click()
    expect(onPick).toHaveBeenCalledWith(qcr)
  })
})
