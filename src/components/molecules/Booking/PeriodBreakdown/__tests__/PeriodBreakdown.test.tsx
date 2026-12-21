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
      t: (k: string, opts?: Record<string, unknown>) => {
        if (opts && typeof opts.count === 'number') {
          return String(opts.count)
        }
        return k
      },
      i18n: { resolvedLanguage: 'fr', language: 'fr' },
    }),
  }
})

import type { BookingPeriod } from '@/domain/booking/types'

import { PeriodBreakdown } from '../index'

const makePeriod = (overrides: Partial<BookingPeriod> = {}): BookingPeriod => ({
  id: 'period-1',
  startDate: '2026-03-15',
  endDate: '2026-03-18',
  price: 6800,
  priceInEuros: 68,
  periodType: 'day',
  quantity: 4,
  unitPriceInCents: 1700,
  unitPriceInEuros: 17,
  totalPriceInEuros: 68,
  ...overrides,
})

describe('PeriodBreakdown', () => {
  it('renders nothing when periods is empty', () => {
    const { container } = render(
      <PeriodBreakdown periods={[]} totalPriceInEuros={0} />
    )
    expect(container.querySelector('div')).toBeNull()
  })

  it('renders period rows when periods are provided', () => {
    const { container } = render(
      <PeriodBreakdown
        periods={[makePeriod()]}
        totalPriceInEuros={68}
        showDetails
      />
    )
    expect(container.textContent).toContain('4')
    expect(container.textContent).toContain('68')
  })

  it('shows effectiveInstanceCount multiplier when period has it', () => {
    const period = makePeriod({
      effectiveInstanceCount: 3,
      priceInEuros: 204, // already includes instance count from API
    })
    const { container } = render(
      <PeriodBreakdown
        periods={[period]}
        totalPriceInEuros={204}
        showDetails
        bookingQuantity={3}
      />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('3')
    expect(text).toContain('4')
  })

  it('falls back to bookingQuantity when effectiveInstanceCount is not set', () => {
    const { container } = render(
      <PeriodBreakdown
        periods={[makePeriod()]}
        totalPriceInEuros={204}
        showDetails
        bookingQuantity={3}
      />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('3')
    expect(text).toContain('4')
  })

  it('does not show unit multiplier when effectiveInstanceCount is 1', () => {
    const period = makePeriod({ effectiveInstanceCount: 1 })
    const { container } = render(
      <PeriodBreakdown
        periods={[period]}
        totalPriceInEuros={68}
        showDetails
        bookingQuantity={1}
      />
    )
    const text = container.textContent ?? ''
    // When effectiveQty=1, the detail line is "quantityLabel × unitPrice" without units prefix
    expect(text).toContain('4 ×')
    expect(text).not.toContain('1 × 4 ×')
  })

  it('displays priceInEuros directly as row total (includes instance count)', () => {
    const period = makePeriod({
      priceInEuros: 102, // 3 instances × 2 days × 17€
      effectiveInstanceCount: 3,
      quantity: 2,
    })
    const { container } = render(
      <PeriodBreakdown
        periods={[period]}
        totalPriceInEuros={102}
        showDetails
        hideHeader
        bookingQuantity={3}
      />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('102')
  })

  it('hides unit multiplier when instanceManagementEnabled is false', () => {
    const period = makePeriod({
      effectiveInstanceCount: 3,
    })
    const { container } = render(
      <PeriodBreakdown
        periods={[period]}
        totalPriceInEuros={68}
        showDetails
        bookingQuantity={3}
        instanceManagementEnabled={false}
      />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('4 ×')
    expect(text).not.toContain('3 ×')
  })

  it('renders partial availability scenario correctly', () => {
    const periods = [
      makePeriod({
        id: 'p1',
        startDate: '2026-03-16',
        endDate: '2026-03-17',
        quantity: 2,
        priceInEuros: 102,
        effectiveInstanceCount: 3,
      }),
      makePeriod({
        id: 'p2',
        startDate: '2026-03-18',
        endDate: '2026-03-19',
        quantity: 2,
        priceInEuros: 68,
        effectiveInstanceCount: 2,
      }),
      makePeriod({
        id: 'p3',
        startDate: '2026-03-20',
        endDate: '2026-03-20',
        quantity: 1,
        priceInEuros: 51,
        effectiveInstanceCount: 3,
      }),
    ]
    const { container } = render(
      <PeriodBreakdown
        periods={periods}
        totalPriceInEuros={221}
        showDetails
        bookingQuantity={3}
      />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('221')
  })
})
