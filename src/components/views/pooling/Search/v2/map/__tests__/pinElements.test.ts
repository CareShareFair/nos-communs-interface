import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ResultPinProperties } from '../hitsToGeoJson'
import {
  CLUSTER_CLASS,
  clusterElement,
  FOLDED_PIN_SELECTOR,
  PIN_DETAIL_CLASS,
  PIN_NAME_CLASS,
  PIN_TEXT_CLASS,
  PIN_THUMB_CLASS,
  pinElement,
} from '../pinElements'

const pin = (
  overrides: Partial<ResultPinProperties> = {}
): ResultPinProperties => ({
  id: 'chaises:0',
  slug: 'chaises',
  shortName: 'Lot de 50 chaises…',
  picture: 'https://cdn.test/chaises.jpg',
  detail: 'Gratuit',
  ariaLabel: 'Lot de 50 chaises pliantes, 2 disponibles, Gratuit',
  relation: 'none',
  coverage: 'none',
  rank: 1,
  ...overrides,
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('pinElement', () => {
  it('is a button named after the whole material, showing its picture, short name and price', () => {
    const button = pinElement(pin(), () => {})

    expect(button.tagName).toBe('BUTTON')
    expect(button.type).toBe('button')
    // Said explicitly: the engine gives a marker without a role `role="img"`.
    expect(button.getAttribute('role')).toBe('button')
    expect(button.getAttribute('aria-label')).toBe(
      'Lot de 50 chaises pliantes, 2 disponibles, Gratuit'
    )
    // The whole name as a tooltip too: the card cuts it, and says not which place it is.
    expect(button.title).toBe(
      'Lot de 50 chaises pliantes, 2 disponibles, Gratuit'
    )
    expect(button.getAttribute('aria-haspopup')).toBe('dialog')
    expect(button.dataset.slug).toBe('chaises')
    expect(button.dataset.testid).toBe('search-map-pin')

    const image = button.querySelector<HTMLImageElement>(
      `.${PIN_THUMB_CLASS} img`
    )
    expect(image?.src).toBe('https://cdn.test/chaises.jpg')
    expect(image?.alt).toBe('')
    expect(button.querySelector(`.${PIN_NAME_CLASS}`)?.textContent).toBe(
      'Lot de 50 chaises…'
    )
    expect(button.querySelector(`.${PIN_DETAIL_CLASS}`)?.textContent).toBe(
      'Gratuit'
    )
    // The card is decorative: assistive technologies read the name of the button.
    for (const part of [PIN_THUMB_CLASS, PIN_TEXT_CLASS]) {
      expect(
        button.querySelector(`.${part}`)?.getAttribute('aria-hidden')
      ).toBe('true')
    }
  })

  it('draws a placeholder without a picture, and under one that fails to load', () => {
    const bare = pinElement(pin({ picture: null }), () => {})
    expect(bare.querySelector(`.${PIN_THUMB_CLASS} svg`)).not.toBe(null)
    expect(bare.querySelector('img')).toBe(null)

    const broken = pinElement(pin(), () => {})
    const image = broken.querySelector('img')
    image?.dispatchEvent(new Event('error'))
    expect(broken.querySelector('img')).toBe(null)
    expect(broken.querySelector(`.${PIN_THUMB_CLASS} svg`)).not.toBe(null)
  })

  it('shows the units of a place of a spread material, and keeps a detail-less pin to its name', () => {
    const spread = pinElement(
      pin({
        detail: '10 ici · Gratuit',
        ariaLabel:
          'Chaise pliante — lieu de retrait 1 sur 2 : 10 disponibles, Gratuit',
      }),
      () => {}
    )
    expect(spread.querySelector(`.${PIN_DETAIL_CLASS}`)?.textContent).toBe(
      '10 ici · Gratuit'
    )
    expect(spread.getAttribute('aria-label')).toBe(
      'Chaise pliante — lieu de retrait 1 sur 2 : 10 disponibles, Gratuit'
    )

    const nameOnly = pinElement(pin({ detail: null }), () => {})
    expect(nameOnly.querySelector(`.${PIN_DETAIL_CLASS}`)).toBe(null)
    expect(nameOnly.querySelector(`.${PIN_TEXT_CLASS}`)?.textContent).toBe(
      'Lot de 50 chaises…'
    )
  })

  it('marks the relation and the availability for the stylesheet', () => {
    const mine = pinElement(
      pin({ relation: 'own', coverage: 'partial' }),
      () => {}
    )
    expect(mine.dataset.relation).toBe('own')
    expect(mine.dataset.coverage).toBe('partial')

    const undated = pinElement(pin({ coverage: 'none' }), () => {})
    expect(undated.dataset.coverage).toBeUndefined()
  })

  it('opens its result on click and points at it while hovered or focused', () => {
    const onClick = vi.fn()
    const enter = vi.fn()
    const leave = vi.fn()
    const button = pinElement(pin(), onClick, { enter, leave })
    document.body.append(button)

    button.click()
    expect(onClick).toHaveBeenCalledWith(button)

    button.dispatchEvent(new Event('mouseenter'))
    button.dispatchEvent(new Event('mouseleave'))
    button.focus()
    button.blur()
    expect(enter).toHaveBeenCalledTimes(2)
    expect(leave).toHaveBeenCalledTimes(2)
  })

  describe('on a touch screen, zoomed out', () => {
    /**
     * A tap: the pointer goes down, then the click comes. The focus is left out: a browser
     * does not always give it to a tapped button, the peek must not rely on it.
     */
    const tap = (button: HTMLButtonElement, pointerType = 'touch') => {
      // jsdom has no PointerEvent: a mouse event wearing the pointer type.
      const down = new MouseEvent('pointerdown')
      Object.defineProperty(down, 'pointerType', { value: pointerType })
      button.dispatchEvent(down)
      button.click()
    }

    const foldedPin = (onClick: () => void) => {
      const container = document.createElement('div')
      container.dataset.pins = 'compact'
      const button = pinElement(pin(), onClick)
      container.append(button)
      document.body.append(container)

      return { container, button }
    }

    it('unfolds a folded pin on the first tap, opens it on the next', () => {
      const onClick = vi.fn()
      const { button } = foldedPin(onClick)
      expect(button.matches(FOLDED_PIN_SELECTOR)).toBe(true)

      tap(button)
      expect(onClick).not.toHaveBeenCalled()
      // Peeked at, the pin is unfolded: its name shows.
      expect(button.dataset.peeked).toBe('true')
      expect(button.matches(FOLDED_PIN_SELECTOR)).toBe(false)

      tap(button)
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('folds a peeked pin back once the pointer or the focus leaves it', () => {
      const onClick = vi.fn()
      const { button } = foldedPin(onClick)

      tap(button)
      // A tap elsewhere: the browsers send the pin a mouseleave.
      button.dispatchEvent(new Event('mouseleave'))
      expect(button.dataset.peeked).toBeUndefined()
      expect(button.matches(FOLDED_PIN_SELECTOR)).toBe(true)
      tap(button)
      expect(onClick).not.toHaveBeenCalled()

      button.focus()
      button.blur()
      expect(button.dataset.peeked).toBeUndefined()
    })

    it('opens at once a pin already unfolded, and any pin under a mouse', () => {
      const onClick = vi.fn()
      const { container, button } = foldedPin(onClick)

      button.dataset.pointed = 'true'
      tap(button)
      expect(onClick).toHaveBeenCalledTimes(1)
      delete button.dataset.pointed

      tap(button, 'mouse')
      expect(onClick).toHaveBeenCalledTimes(2)
      expect(button.dataset.peeked).toBeUndefined()

      container.dataset.pins = 'cards'
      tap(button)
      expect(onClick).toHaveBeenCalledTimes(3)
    })
  })
})

describe('clusterElement', () => {
  it('is a button named for its group, showing the count, that opens the group', () => {
    const onClick = vi.fn()
    const button = clusterElement(12, '12 résultats ici', onClick)

    expect(button.tagName).toBe('BUTTON')
    expect(button.type).toBe('button')
    expect(button.getAttribute('role')).toBe('button')
    expect(button.className).toBe(CLUSTER_CLASS)
    expect(button.textContent).toBe('12')
    expect(button.getAttribute('aria-label')).toBe('12 résultats ici')
    expect(button.dataset.testid).toBe('search-map-cluster')

    button.click()
    expect(onClick).toHaveBeenCalledWith(button)
  })
})
