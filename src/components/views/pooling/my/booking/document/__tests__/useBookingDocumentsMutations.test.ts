import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  MyBookingDocumentsPriceTabDocument,
  RegenerateBookingContractMaterialBookingDocument,
  SendBookingContractForSignatureMaterialBookingDocument,
} from '@/graphql/api/generated'

const mutationOptions = new Map<unknown, { refetchQueries?: unknown }>()
vi.mock('@apollo/client/react', () => ({
  useMutation: (document: unknown, options: { refetchQueries?: unknown }) => {
    mutationOptions.set(document, options)
    return [vi.fn(), { loading: false }]
  },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}))

vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import { useBookingDocumentsMutations } from '../useBookingDocumentsMutations'

const BOOKING_IRI = '/material_bookings/b1'

describe('useBookingDocumentsMutations', () => {
  it.each([
    ['regenerate', RegenerateBookingContractMaterialBookingDocument],
    [
      'send for signature',
      SendBookingContractForSignatureMaterialBookingDocument,
    ],
  ])('refetches the documents tab query after %s', (_, document) => {
    renderHook(() =>
      useBookingDocumentsMutations({
        bookingId: BOOKING_IRI,
        bookingIri: BOOKING_IRI,
      })
    )

    expect(mutationOptions.get(document)?.refetchQueries).toEqual([
      {
        query: MyBookingDocumentsPriceTabDocument,
        variables: { id: BOOKING_IRI },
      },
    ])
  })
})
