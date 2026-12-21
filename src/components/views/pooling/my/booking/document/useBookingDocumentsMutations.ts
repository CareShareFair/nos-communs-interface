import { useMutation } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  MyBookingDocumentsPriceTabDocument,
  RegenerateBookingContractMaterialBookingDocument,
  SendBookingContractForSignatureMaterialBookingDocument,
} from '@/graphql/api/generated'

type UseBookingDocumentsMutationsArgs = {
  bookingId: string
  bookingIri: string
}

export function useBookingDocumentsMutations({
  bookingId,
  bookingIri,
}: UseBookingDocumentsMutationsArgs) {
  const { t } = useTranslation()

  const [regenerateContract, { loading: regenerating }] = useMutation(
    RegenerateBookingContractMaterialBookingDocument,
    {
      refetchQueries: [
        {
          query: MyBookingDocumentsPriceTabDocument,
          variables: { id: bookingIri },
        },
      ],
      awaitRefetchQueries: true,
    }
  )

  const [sendForSignature, { loading: sendingForSignature }] = useMutation(
    SendBookingContractForSignatureMaterialBookingDocument,
    {
      refetchQueries: [
        {
          query: MyBookingDocumentsPriceTabDocument,
          variables: { id: bookingIri },
        },
      ],
      awaitRefetchQueries: true,
    }
  )

  const onRegenerateContract = useCallback(
    async (force = false) => {
      try {
        await regenerateContract({
          variables: { id: bookingId, force },
        })
        toast.success(
          t('pooling.booking.show.contract.toast.regenerateSuccess')
        )
      } catch {
        toast.error(t('pooling.booking.show.contract.toast.regenerateError'))
      }
    },
    [bookingId, regenerateContract, t]
  )

  const onSendForSignature = useCallback(async () => {
    try {
      await sendForSignature({ variables: { id: bookingId } })
      toast.success(t('pooling.booking.show.signature.toast.sendSuccess'))
    } catch {
      toast.error(t('pooling.booking.show.signature.toast.sendError'))
    }
  }, [bookingId, sendForSignature, t])

  return {
    onRegenerateContract,
    onSendForSignature,
    regenerating,
    sendingForSignature,
  }
}
