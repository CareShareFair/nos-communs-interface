import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { MyBookingRow } from '../types'
import { useBookingsBulkDecision } from '../useBookingsBulkDecision'

const changeStatus = vi.fn()
const toastSuccess = vi.fn()
const toastWarning = vi.fn()
const evict = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { count?: number; names?: string }) =>
      `${key}:${opts?.count ?? ''}:${opts?.names ?? ''}`,
  }),
}))
const query = vi.fn()

vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ cache: { evict, gc: vi.fn() }, query }),
  useMutation: () => [changeStatus],
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))
vi.mock('react-toastify', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    warning: (...a: unknown[]) => toastWarning(...a),
    error: vi.fn(),
  },
}))

const booking = (id: string, transitions: string[]) =>
  ({
    id,
    status: 'pending',
    statusTransitionAvailables: transitions,
    material: { name: `Material ${id}` },
  }) as unknown as MyBookingRow

beforeEach(() => {
  changeStatus.mockReset()
  query.mockReset()
  toastSuccess.mockReset()
  toastWarning.mockReset()
  evict.mockReset()
})

describe('useBookingsBulkDecision', () => {
  it('tells the accepted ones from those the API refused', async () => {
    const onDone = vi.fn()
    changeStatus
      .mockResolvedValueOnce({
        data: { changeStatusMaterialBooking: { materialBooking: { id: 'a' } } },
      })
      .mockRejectedValueOnce(
        new (await import('@apollo/client/errors')).CombinedGraphQLErrors({
          errors: [{ message: 'unavailable' }],
        })
      )
    const { result } = renderHook(() => useBookingsBulkDecision(onDone))

    await act(() =>
      result.current.decide('confirm', [
        booking('a', ['confirm']),
        booking('b', ['confirm']),
      ])
    )

    expect(changeStatus).toHaveBeenCalledTimes(2)
    expect(toastSuccess).toHaveBeenCalledWith(
      'toasts:pooling.booking.bulk.decision.confirm:1:'
    )
    expect(toastWarning).toHaveBeenCalledWith(
      'toasts:pooling.booking.bulk.decision.refused:1:Material b'
    )
    expect(evict).toHaveBeenCalled()
    expect(onDone).toHaveBeenCalled()
  })

  it('leaves the returns that need a checklist or a count to be confirmed one by one', async () => {
    query
      .mockResolvedValueOnce({ data: { materialBooking: { id: 'a' } } })
      .mockResolvedValueOnce({
        data: {
          materialBooking: {
            id: 'b',
            returnChecklistItems: { edges: [{ node: { id: 'item' } }] },
          },
        },
      })
    changeStatus.mockResolvedValue({
      data: { changeStatusMaterialBooking: { materialBooking: { id: 'a' } } },
    })
    const { result } = renderHook(() => useBookingsBulkDecision(vi.fn()))

    await act(() =>
      result.current.decide('return', [
        booking('a', ['return']),
        booking('b', ['return']),
      ])
    )

    expect(changeStatus).toHaveBeenCalledTimes(1)
    expect(changeStatus).toHaveBeenCalledWith({
      variables: { id: 'a', transition: 'return' },
    })
    expect(toastSuccess).toHaveBeenCalledWith(
      'toasts:pooling.booking.bulk.decision.return:1:'
    )
    expect(toastWarning).toHaveBeenCalledWith(
      'toasts:pooling.booking.bulk.decision.oneByOne:1:Material b'
    )
  })
})
