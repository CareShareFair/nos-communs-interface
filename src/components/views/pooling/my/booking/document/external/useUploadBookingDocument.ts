import { useMutation } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  type BookingContract__DocumentFragment,
  BookingExternalDocumentContextDocument,
  MyBookingDocumentsPriceTabDocument,
  PlaceBookingContractSignatureFieldsDocument,
  UploadBookingContractDocumentDocument,
} from '@/graphql/api/generated'

import { externalDocumentErrorToastKey } from './externalDocumentErrors'
import type { SignatureFieldLayout } from './signatureZonesUtils'

export type UploadBookingDocumentValues = {
  file: File
  ownerAlreadySigned: boolean
  borrowerAlreadySigned: boolean
  /** CircleContractSignatory IRI; null lets the API pick the first configured one. */
  ownerSignatory: string | null
}

// Documents, not `{query, variables}`: only the queries mounted right now are refetched, so
// the status button can open the dialog from a list without loading the documents tab. Their
// payloads leave the booking status out (only the item query resolves it), hence the refetch.
const REFETCH = [
  BookingExternalDocumentContextDocument,
  MyBookingDocumentsPriceTabDocument,
]

/** Uploads the community's file, then places the remaining signers' zones and sends it. */
export function useUploadBookingDocument(bookingIri: string) {
  const { t } = useTranslation()
  const [uploadMutation, { loading: uploading }] = useMutation(
    UploadBookingContractDocumentDocument,
    { refetchQueries: REFETCH }
  )
  const [placeMutation, { loading: placing }] = useMutation(
    PlaceBookingContractSignatureFieldsDocument,
    { refetchQueries: REFETCH }
  )

  /** The uploaded contract, or null once the failure has been toasted. */
  const upload = useCallback(
    async (
      values: UploadBookingDocumentValues
    ): Promise<BookingContract__DocumentFragment | null> => {
      try {
        const { data } = await uploadMutation({
          variables: { id: bookingIri, ...values },
        })
        const contract =
          data?.uploadBookingContractDocumentMaterialBooking?.materialBooking
            ?.contract ?? null
        toast.success(
          t('toasts:pooling.booking.externalDocument.uploadSuccess')
        )
        return contract
      } catch (error) {
        toast.error(t(externalDocumentErrorToastKey(error, 'upload')))
        return null
      }
    },
    [bookingIri, t, uploadMutation]
  )

  /** True once the zones are stored and the document sent for signature. */
  const place = useCallback(
    async (layout: SignatureFieldLayout): Promise<boolean> => {
      try {
        await placeMutation({ variables: { id: bookingIri, layout } })
        toast.success(t('toasts:pooling.booking.externalDocument.zonesSaved'))
        return true
      } catch (error) {
        toast.error(t(externalDocumentErrorToastKey(error, 'zones')))
        return false
      }
    },
    [bookingIri, placeMutation, t]
  )

  return { upload, uploading, place, placing }
}
