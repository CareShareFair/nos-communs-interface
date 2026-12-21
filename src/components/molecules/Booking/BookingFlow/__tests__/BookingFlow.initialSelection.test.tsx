import { waitFor } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { useBookingStore } from '@/stores/booking/bookingStore'
import { render } from '@/test-utils'

import { BookingFlow } from '../index'
import type { BookingFlowProps } from '../types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))

// The estimate is not what is under test: it never answers.
const fetchEstimate = vi.fn(() => new Promise<never>(() => undefined))

const renderFlow = (props: Partial<BookingFlowProps> = {}) =>
  render(
    <BookingFlow
      materialId="/materials/chaise"
      fetchEstimate={fetchEstimate}
      instanceManagementEnabled
      availableInstanceCount={12}
      {...props}
    />
  )

const state = () => useBookingStore.getState()

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

beforeEach(() => {
  state().reset()
  // A previous booking left its selection behind.
  state().setDates('2026-03-02', '2026-03-04')
  state().setQuantity(7)
})

describe('BookingFlow initial selection (COM-274)', () => {
  it('starts empty at one unit without a selection (unchanged)', async () => {
    renderFlow()

    await waitFor(() => expect(state().initialized).toBe(true))
    expect(state().startDate).toBeNull()
    expect(state().endDate).toBeNull()
    expect(state().quantity).toBe(1)
  })

  it('opens on the dates and quantity of the selection', async () => {
    renderFlow({
      initialSelection: {
        startDate: '2026-06-14',
        endDate: '2026-06-15',
        quantity: 4,
      },
    })

    await waitFor(() => expect(state().initialized).toBe(true))
    expect(state().startDate).toBe('2026-06-14')
    expect(state().endDate).toBe('2026-06-15')
    expect(state().quantity).toBe(4)
  })

  it('bounds the quantity by the stock and the pricing limits', async () => {
    const { unmount } = renderFlow({
      userMaxQuantityLimit: 5,
      initialSelection: { startDate: '2026-06-14', quantity: 40 },
    })
    await waitFor(() => expect(state().initialized).toBe(true))
    expect(state().quantity).toBe(5)
    unmount()

    renderFlow({
      availableInstanceCount: 3,
      initialSelection: { startDate: '2026-06-14', quantity: 40 },
    })
    await waitFor(() => expect(state().quantity).toBe(3))

    state().reset()
  })

  it('lifts the quantity to the pricing minimum', async () => {
    renderFlow({
      userMinQuantityLimit: 2,
      initialSelection: { startDate: '2026-06-14', quantity: 1 },
    })

    await waitFor(() => expect(state().initialized).toBe(true))
    expect(state().quantity).toBe(2)
  })

  it('keeps one unit for a material without unit management or with variants', async () => {
    const selection = { startDate: '2026-06-14', quantity: 4 }
    const { unmount } = renderFlow({
      instanceManagementEnabled: false,
      initialSelection: selection,
    })
    await waitFor(() => expect(state().initialized).toBe(true))
    expect(state().quantity).toBe(1)
    expect(state().startDate).toBe('2026-06-14')
    unmount()

    renderFlow({ quantityLocked: true, initialSelection: selection })
    await waitFor(() => expect(state().initialized).toBe(true))
    expect(state().quantity).toBe(1)
  })

  it('asks for the estimate of the selection right away', async () => {
    renderFlow({
      initialSelection: {
        startDate: '2026-06-14',
        endDate: '2026-06-15',
        quantity: 2,
      },
    })

    await waitFor(() => expect(fetchEstimate).toHaveBeenCalled(), {
      timeout: 3000,
    })
    expect(fetchEstimate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        startDate: '2026-06-14',
        endDate: '2026-06-15',
        quantity: 2,
      })
    )
  })
})
