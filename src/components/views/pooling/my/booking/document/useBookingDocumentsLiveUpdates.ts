import { useApolloClient } from '@apollo/client/react'
import { useCallback, useEffect, useMemo } from 'react'

import { MyBookingDocumentsPriceTabDocument } from '@/graphql/api/generated'
import { useMercureSse } from '@/hooks/useMercureSse'
import { useMercureSubscribeToken } from '@/hooks/useMercureSubscribeToken'

import type { BookingDocumentsDerived } from './deriveBookingDocumentsState'
import type { BookingForDocuments } from './types'

type UseBookingDocumentsLiveUpdatesArgs = {
  authToken: string | null | undefined
  bookingIri: string
  booking: BookingForDocuments
  derived: Pick<BookingDocumentsDerived, 'contract' | 'generationStatus'>
}

// Both the generated contract completing and an external document being
// uploaded or sent for signature change what the documents tab shows.
const CONTRACT_EVENTS = new Set([
  'booking_contract_completed',
  'booking_contract_updated',
])

/**
 * Refetches the documents tab when the contract changes (Mercure) or polls
 * while its row or its generation is pending.
 */
export function useBookingDocumentsLiveUpdates({
  authToken,
  bookingIri,
  booking,
  derived,
}: UseBookingDocumentsLiveUpdatesArgs) {
  const apolloClient = useApolloClient()
  const { token: mercureToken, topics: mercureTopics } =
    useMercureSubscribeToken(authToken ?? null)

  const refetchBooking = useCallback(() => {
    void apolloClient.query({
      query: MyBookingDocumentsPriceTabDocument,
      variables: { id: bookingIri },
      fetchPolicy: 'network-only',
    })
  }, [apolloClient, bookingIri])

  const bookingContractsTopic = useMemo(
    () =>
      mercureTopics.find((topic) => topic.endsWith('/booking-contracts')) ??
      null,
    [mercureTopics]
  )

  useMercureSse({
    topics: bookingContractsTopic ? [bookingContractsTopic] : [],
    mercureToken,
    enabled: !!mercureToken && !!bookingContractsTopic,
    onData: (data) => {
      try {
        const payload = JSON.parse(data) as {
          type?: string
          bookingIri?: string
        }
        if (
          CONTRACT_EVENTS.has(payload.type ?? '') &&
          payload.bookingIri === bookingIri
        ) {
          refetchBooking()
        }
      } catch {
        // ignore invalid payload
      }
    },
  })

  useEffect(() => {
    const { contract, generationStatus } = derived
    // The row is created by an async worker, so a missing contract is polled
    // whatever the source; an external contract awaiting its upload is not.
    const shouldWatchGeneration =
      booking.status === 'confirmed' &&
      (!contract || generationStatus === 'pending')

    if (!shouldWatchGeneration) {
      return
    }

    let attempts = 0
    const maxAttempts = 20
    const interval = window.setInterval(() => {
      attempts += 1
      refetchBooking()
      if (attempts >= maxAttempts) {
        window.clearInterval(interval)
      }
    }, 3000)

    return () => {
      window.clearInterval(interval)
    }
  }, [
    booking.status,
    derived.contract?.id ?? null,
    derived.generationStatus,
    refetchBooking,
  ])

  return { refetchBooking }
}
