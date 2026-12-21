import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUpdate = vi.fn()

vi.mock('@apollo/client/react', () => ({
  useMutation: () => [mockUpdate, { loading: false }],
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}))

const toastSuccess = vi.fn()
const toastError = vi.fn()
vi.mock('react-toastify', () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: (...args: unknown[]) => toastError(...args),
  },
}))

import { useBookingVariantAdjustment } from '../useBookingVariantAdjustment'

const node = (
  id: string,
  valueIds: string[],
  labels: string[],
  quantity: number,
  availableForPeriod: number | null
) => ({
  node: {
    id,
    quantity,
    label: labels.join(' · '),
    selection: valueIds.map((valueId, i) => ({
      axisName: i === 0 ? 'Couleur' : 'Taille',
      valueId,
      valueLabel: labels[i],
    })),
    combinationKey: [...valueIds].sort().join('|'),
    availableForPeriod,
    conflicts: [],
  },
})

const booking = (edges: ReturnType<typeof node>[], status = 'pending') => ({
  id: '/api/material_bookings/b1',
  status,
  variantLines: { edges },
})

// Jaune M: 3 asked, 4 free · Rouge L: 2 asked, 1 free · Rouge S: 1 asked, 0 free
const conflicting = booking([
  node('l1', ['yellow', 'm'], ['Jaune', 'M'], 3, 4),
  node('l2', ['red', 'l'], ['Rouge', 'L'], 2, 1),
  node('l3', ['red', 's'], ['Rouge', 'S'], 1, 0),
])

describe('useBookingVariantAdjustment', () => {
  beforeEach(() => {
    mockUpdate.mockReset()
    toastSuccess.mockReset()
    toastError.mockReset()
  })

  it('flags a conflict when a line asks for more than is free', () => {
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: true })
    )
    expect(result.current.hasConflict).toBe(true)
    expect(result.current.mode).toBe('view')
    expect(result.current.canAdjust).toBe(true)
    expect(result.current.axisNames).toEqual(['Couleur', 'Taille'])
    expect(
      result.current.rows.map((row) => [
        row.proposed,
        row.remaining,
        row.shortfall,
      ])
    ).toEqual([
      [3, 1, 0],
      [2, -1, 1],
      [1, -1, 1],
    ])
  })

  it('reports no conflict when every line is covered', () => {
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({
        booking: booking([
          node('l1', ['yellow', 'm'], ['Jaune', 'M'], 3, 4),
          node('l2', ['red', 'l'], ['Rouge', 'L'], 2, null),
        ]),
        isOwner: true,
      })
    )
    expect(result.current.hasConflict).toBe(false)
  })

  it('only lets the owner adjust a pending or counter-proposed booking', () => {
    const borrower = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: false })
    )
    expect(borrower.result.current.canAdjust).toBe(false)
    const confirmed = renderHook(() =>
      useBookingVariantAdjustment({
        booking: { ...conflicting, status: 'confirmed' },
        isOwner: true,
      })
    )
    expect(confirmed.result.current.canAdjust).toBe(false)
  })

  it('prefills the proposal with min(requested, available)', () => {
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: true })
    )
    act(() => result.current.startAdjust())
    expect(result.current.mode).toBe('adjust')
    expect(result.current.proposed).toEqual({ l1: 3, l2: 1, l3: 0 })
    expect(result.current.rows.map((row) => row.remaining)).toEqual([1, 0, 0])
    expect(result.current.canSend).toBe(true)
  })

  it('caps a proposed quantity at what is free', () => {
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: true })
    )
    act(() => result.current.startAdjust())
    act(() => result.current.setProposed('l2', 5))
    expect(result.current.proposed.l2).toBe(1)
    act(() => result.current.setProposed('l1', -2))
    expect(result.current.proposed.l1).toBe(0)
  })

  it('cannot send an empty proposal or outside adjust mode', () => {
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: true })
    )
    expect(result.current.canSend).toBe(false)
    act(() => result.current.startAdjust())
    act(() => {
      result.current.setProposed('l1', 0)
      result.current.setProposed('l2', 0)
    })
    expect(result.current.canSend).toBe(false)
    act(() => result.current.cancelAdjust())
    expect(result.current.mode).toBe('view')
  })

  it('sends the capped lines, dropping the empty ones', async () => {
    mockUpdate.mockResolvedValue({
      data: {
        updateRequestedQuantityMaterialBooking: {
          materialBooking: { id: '/api/material_bookings/b1' },
        },
      },
    })
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: true })
    )
    act(() => result.current.startAdjust())
    await act(async () => {
      await result.current.send()
    })
    expect(mockUpdate).toHaveBeenCalledTimes(1)
    const options = mockUpdate.mock.calls[0][0]
    expect(options.variables).toEqual({
      input: {
        id: '/api/material_bookings/b1',
        requestedQuantity: 4,
        variantLines: [
          { valueIds: ['yellow', 'm'], quantity: 3 },
          { valueIds: ['red', 'l'], quantity: 1 },
        ],
      },
    })
    expect(options.refetchQueries).toEqual(
      expect.arrayContaining([
        'myBookingBase',
        'myBookingUnitsOptionsTab',
        'myBookingInstances',
      ])
    )
    expect(toastSuccess).toHaveBeenCalledWith(
      'toasts:pooling.booking.variantAdjustment.sent'
    )
    expect(result.current.mode).toBe('view')
  })

  it('stays in adjust mode and toasts when sending fails', async () => {
    mockUpdate.mockRejectedValue(new Error('boom'))
    const { result } = renderHook(() =>
      useBookingVariantAdjustment({ booking: conflicting, isOwner: true })
    )
    act(() => result.current.startAdjust())
    await act(async () => {
      await result.current.send()
    })
    expect(toastError).toHaveBeenCalledWith(
      'toasts:pooling.booking.updateQuantity.error'
    )
    expect(result.current.mode).toBe('adjust')
  })
})
