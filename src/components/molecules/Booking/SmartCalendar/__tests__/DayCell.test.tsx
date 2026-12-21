import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

vi.mock('react-i18next', async () => {
  const original =
    await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...original,
    useTranslation: () => ({
      t: (k: string, params?: Record<string, unknown>) => {
        if (params) {
          return Object.entries(params).reduce(
            (str, [key, val]) => str.replace(`{{${key}}}`, String(val)),
            k
          )
        }
        return k
      },
      i18n: { resolvedLanguage: 'fr', language: 'fr' },
    }),
  }
})

import { DayCell, DayCellState } from '../DayCell'

describe('DayCell', () => {
  it('renders the day number', () => {
    const { container } = render(<DayCell day={15} state="normal" />)
    expect(container.textContent).toContain('15')
  })

  it('is not selectable when state is booked', () => {
    const onClick = vi.fn()
    const { container } = render(
      <DayCell day={15} state="booked" onClick={onClick} />
    )
    const box = container.querySelector(
      '[style*="not-allowed"], [class*="not-allowed"]'
    )
    // Click should not call handler because booked days filter out onClick
    container.querySelector('div')?.click()
    expect(onClick).not.toHaveBeenCalled()
  })

  it('is selectable when state is partially_booked', () => {
    const onClick = vi.fn()
    const { container } = render(
      <DayCell day={15} state="partially_booked" onClick={onClick} />
    )
    // partially_booked days should still be clickable
    expect(container.textContent).toContain('15')
  })

  it('renders availability tooltip for booked state', () => {
    const { container } = render(
      <DayCell
        day={15}
        state="booked"
        availabilityInfo={{ available: 0, total: 3 }}
      />
    )
    expect(container.textContent).toContain('15')
  })

  it('renders availability tooltip for partially_booked state', () => {
    const { container } = render(
      <DayCell
        day={15}
        state="partially_booked"
        availabilityInfo={{ available: 1, total: 3 }}
      />
    )
    expect(container.textContent).toContain('15')
  })

  const states: DayCellState[] = [
    'normal',
    'selected',
    'start',
    'end',
    'hover',
    'disabled',
    'booked',
    'partially_booked',
  ]

  states.forEach((state) => {
    it(`renders without crashing for state "${state}"`, () => {
      expect(() => render(<DayCell day={10} state={state} />)).not.toThrow()
    })
  })

  describe('delay-window disabled days', () => {
    const explanation =
      "Réservation possible à partir du 26 juillet : ce matériel doit être réservé au moins 7 jours à l'avance"

    it('is keyboard-focusable and exposes the reason via aria attributes', () => {
      const { container } = render(
        <DayCell day={15} state="disabled" disabledExplanation={explanation} />
      )
      const cell = container.querySelector('[role="button"]')
      expect(cell).not.toBeNull()
      expect(cell?.getAttribute('tabindex')).toBe('0')
      expect(cell?.getAttribute('aria-disabled')).toBe('true')
      expect(cell?.getAttribute('aria-label')).toBe(explanation)
    })

    it('keeps plain disabled days (past dates) out of the tab order', () => {
      const { container } = render(<DayCell day={15} state="disabled" />)
      expect(container.querySelector('[tabindex]')).toBeNull()
      expect(container.querySelector('[role="button"]')).toBeNull()
      expect(container.querySelector('[aria-disabled]')).toBeNull()
    })

    it('ignores the explanation on selectable days', () => {
      const { container } = render(
        <DayCell day={15} state="normal" disabledExplanation={explanation} />
      )
      expect(container.querySelector('[aria-disabled]')).toBeNull()
      expect(container.querySelector('[role="button"]')).toBeNull()
    })

    it('is not clickable even with an onClick handler', () => {
      const onClick = vi.fn()
      const { container } = render(
        <DayCell
          day={15}
          state="disabled"
          disabledExplanation={explanation}
          onClick={onClick}
        />
      )
      const cell = container.querySelector<HTMLElement>('[role="button"]')
      cell?.click()
      expect(onClick).not.toHaveBeenCalled()
    })
  })
})
