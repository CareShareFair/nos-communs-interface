import { useMutation } from '@apollo/client/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  MyBookingBaseDocument,
  MyBookingDocument,
  MyBookingDocumentsPriceTabDocument,
  UpdateBookingOptionsMaterialBookingDocument,
} from '@/graphql/api/generated'

import {
  bookingOptionsFingerprintFromEdges,
  buildUpdateBookingOptionsMutationRows,
  isBookingOptionsQuantitiesDirty,
  mergedBookingOptionsQuantities,
  reconcileBookingOptionsLocalWithCaps,
} from '../bookingOptionsQuantityDraft'

type Args = {
  bookingId: string
  bookingStatus: string
  bookingOptionsEdges:
    | Array<{
        node?: { id?: string | null; quantity?: number | null } | null
      } | null>
    | null
    | undefined
  bookingIri: string
  bookingOptionsValue: Record<string, number>
  bookingOptionsMaxById: Record<string, number>
  bookingOptionsMinById: Record<string, number>
  lineIdByMaterialOptionId: Record<string, string>
  unitCountForCaps: number
}

export function useBookingShowMaterialOptionsQuantities({
  bookingId,
  bookingStatus,
  bookingOptionsEdges,
  bookingIri,
  bookingOptionsValue,
  bookingOptionsMaxById,
  bookingOptionsMinById,
  lineIdByMaterialOptionId,
  unitCountForCaps,
}: Args) {
  const { t } = useTranslation()
  const [bookingOptionsQtyLocal, setBookingOptionsQtyLocal] = useState<Record<
    string,
    number
  > | null>(null)

  const bookingOptionsFingerprint = useMemo(
    () => bookingOptionsFingerprintFromEdges(bookingOptionsEdges),
    [bookingOptionsEdges]
  )

  useEffect(() => {
    setBookingOptionsQtyLocal(null)
  }, [bookingId, bookingStatus, bookingOptionsFingerprint])

  useEffect(() => {
    setBookingOptionsQtyLocal((prev) =>
      reconcileBookingOptionsLocalWithCaps(
        prev,
        bookingOptionsValue,
        bookingOptionsMinById,
        bookingOptionsMaxById
      )
    )
  }, [
    unitCountForCaps,
    bookingOptionsMinById,
    bookingOptionsMaxById,
    bookingOptionsValue,
  ])

  const mergedBookingOptionsValue = useMemo(
    () =>
      mergedBookingOptionsQuantities(
        bookingOptionsValue,
        bookingOptionsQtyLocal
      ),
    [bookingOptionsQtyLocal, bookingOptionsValue]
  )

  const isDirty = useMemo(
    () =>
      isBookingOptionsQuantitiesDirty(
        bookingOptionsQtyLocal,
        bookingOptionsValue,
        mergedBookingOptionsValue
      ),
    [bookingOptionsQtyLocal, bookingOptionsValue, mergedBookingOptionsValue]
  )

  const [updateBookingOptions, { loading: saving }] = useMutation(
    UpdateBookingOptionsMaterialBookingDocument,
    {
      refetchQueries: [
        { query: MyBookingDocument, variables: { id: bookingIri } },
        { query: MyBookingBaseDocument, variables: { id: bookingIri } },
        {
          query: MyBookingDocumentsPriceTabDocument,
          variables: { id: bookingIri },
        },
      ],
      awaitRefetchQueries: true,
    }
  )

  const handleSave = useCallback(async (): Promise<boolean> => {
    const rows = buildUpdateBookingOptionsMutationRows(
      bookingOptionsValue,
      mergedBookingOptionsValue,
      lineIdByMaterialOptionId,
      bookingOptionsMinById,
      bookingOptionsMaxById
    )

    try {
      await updateBookingOptions({
        variables: {
          input: {
            id: bookingIri,
            optionQuantitiesJson: JSON.stringify(rows),
          },
        },
      })
      setBookingOptionsQtyLocal(null)
      toast.success(t('toasts:pooling.booking.updateBookingOptions.success'))
      return true
    } catch {
      toast.error(t('toasts:pooling.booking.updateBookingOptions.error'))
      return false
    }
  }, [
    bookingIri,
    bookingOptionsMaxById,
    bookingOptionsMinById,
    bookingOptionsValue,
    lineIdByMaterialOptionId,
    mergedBookingOptionsValue,
    t,
    updateBookingOptions,
  ])

  return {
    mergedBookingOptionsValue,
    setBookingOptionsQtyLocal,
    isDirty,
    saving,
    handleSave,
  }
}
