import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MyBookingDocumentsPriceTabDocument } from '@/graphql/api/generated'

const mockQuery = vi.fn()
vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ query: mockQuery }),
}))

vi.mock('@/hooks/useMercureSubscribeToken', () => ({
  useMercureSubscribeToken: () => ({
    token: 'mercure-token',
    topics: ['https://api.test/users/u1/booking-contracts'],
  }),
}))

let onData: ((data: string) => void) | null = null
vi.mock('@/hooks/useMercureSse', () => ({
  useMercureSse: (options: { onData: (data: string) => void }) => {
    onData = options.onData
  },
}))

import type { BookingForDocuments } from '../types'
import { useBookingDocumentsLiveUpdates } from '../useBookingDocumentsLiveUpdates'

const BOOKING_IRI = '/material_bookings/b1'

type Contract = BookingForDocuments['contract']

const renderLiveUpdates = (
  contract: Contract,
  generationStatus: string | null | undefined,
  status = 'confirmed'
) =>
  renderHook(() =>
    useBookingDocumentsLiveUpdates({
      authToken: 'jwt',
      bookingIri: BOOKING_IRI,
      booking: { id: BOOKING_IRI, status } as unknown as BookingForDocuments,
      derived: { contract, generationStatus },
    })
  )

const contractWith = (generationStatus: string) =>
  ({ id: '/material_booking_contracts/c1', generationStatus }) as Contract

const expectDocumentsTabRefetch = () =>
  expect(mockQuery).toHaveBeenCalledWith({
    query: MyBookingDocumentsPriceTabDocument,
    variables: { id: BOOKING_IRI },
    fetchPolicy: 'network-only',
  })

describe('useBookingDocumentsLiveUpdates', () => {
  beforeEach(() => {
    mockQuery.mockReset()
    onData = null
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('Mercure events', () => {
    it.each(['booking_contract_completed', 'booking_contract_updated'])(
      'refetches the documents tab query on %s for this booking',
      (type) => {
        renderLiveUpdates(contractWith('completed'), 'completed')

        onData?.(JSON.stringify({ type, bookingIri: BOOKING_IRI }))

        expect(mockQuery).toHaveBeenCalledTimes(1)
        expectDocumentsTabRefetch()
      }
    )

    it('ignores events for another booking', () => {
      renderLiveUpdates(contractWith('completed'), 'completed')

      onData?.(
        JSON.stringify({
          type: 'booking_contract_updated',
          bookingIri: '/material_bookings/other',
        })
      )

      expect(mockQuery).not.toHaveBeenCalled()
    })

    it('ignores unknown event types and invalid payloads', () => {
      renderLiveUpdates(contractWith('completed'), 'completed')

      onData?.(
        JSON.stringify({ type: 'booking_updated', bookingIri: BOOKING_IRI })
      )
      onData?.('not json')

      expect(mockQuery).not.toHaveBeenCalled()
    })
  })

  describe('polling', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    it('polls the documents tab query while the contract row does not exist yet', () => {
      renderLiveUpdates(undefined, undefined)

      vi.advanceTimersByTime(3000)

      expect(mockQuery).toHaveBeenCalledTimes(1)
      expectDocumentsTabRefetch()
    })

    it('stops after twenty attempts', () => {
      renderLiveUpdates(undefined, undefined)

      vi.advanceTimersByTime(3000 * 25)

      expect(mockQuery).toHaveBeenCalledTimes(20)
    })

    it('polls while the generation is pending', () => {
      renderLiveUpdates(contractWith('pending'), 'pending')

      vi.advanceTimersByTime(3000)

      expect(mockQuery).toHaveBeenCalledTimes(1)
    })

    it('does not poll an external contract awaiting its upload', () => {
      renderLiveUpdates(contractWith('awaiting_upload'), 'awaiting_upload')

      vi.advanceTimersByTime(3000 * 5)

      expect(mockQuery).not.toHaveBeenCalled()
    })

    it('does not poll a booking that is not confirmed', () => {
      renderLiveUpdates(undefined, undefined, 'pending')

      vi.advanceTimersByTime(3000 * 5)

      expect(mockQuery).not.toHaveBeenCalled()
    })
  })
})
