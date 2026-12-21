import React, { memo, useEffect, useMemo } from 'react'

import { BookingMaterialOptionsPicker } from '@/components/molecules/Booking/BookingMaterialOptionsPicker'
import { countRecurrenceOccurrences } from '@/utils/recurrence'

import { BookingShowConsumableShortageAlert } from './BookingShowConsumableShortageAlert'
import { buildBookingShowMaterialOptionsPickerState } from './buildBookingShowMaterialOptionsPickerState'
import { useBookingShowMaterialOptionsQuantities } from './hooks/useBookingShowMaterialOptionsQuantities'
import { buildOwnerConsumableShortageLines } from './ownerConsumableShortageLines'
import type { BookingShowMaterialOptionsSectionProps } from './types'

const BookingShowMaterialOptionsSectionBase = ({
  booking,
  bookingIri,
  canEditOptionQuantities,
  isMaterialOwner = false,
  requestedUnitCountForCaps,
  onPersistRegistration,
}: BookingShowMaterialOptionsSectionProps) => {
  const bookingOptionsSectionReadOnly = [
    'canceled',
    'rejected',
    'returned',
    'closed',
  ].includes(booking.status)

  const optionsReadOnly =
    bookingOptionsSectionReadOnly || !canEditOptionQuantities

  const {
    bookingOptionsItems,
    bookingOptionsValue,
    bookingOptionsMaxById,
    bookingOptionsMinById,
    lineIdByMaterialOptionId,
  } = useMemo(
    () =>
      buildBookingShowMaterialOptionsPickerState(
        booking,
        requestedUnitCountForCaps
      ),
    [booking, requestedUnitCountForCaps]
  )

  const ownerConsumableShortageLines = useMemo(
    () => buildOwnerConsumableShortageLines(booking.bookingOptions?.edges),
    [booking.bookingOptions?.edges]
  )

  const unitCountForCaps = Math.max(
    1,
    requestedUnitCountForCaps ?? booking.requestedQuantity ?? 1
  )

  const {
    mergedBookingOptionsValue,
    setBookingOptionsQtyLocal,
    isDirty,
    saving,
    handleSave,
  } = useBookingShowMaterialOptionsQuantities({
    bookingId: booking.id,
    bookingStatus: booking.status,
    bookingOptionsEdges: booking.bookingOptions?.edges,
    bookingIri,
    bookingOptionsValue,
    bookingOptionsMaxById,
    bookingOptionsMinById,
    lineIdByMaterialOptionId,
    unitCountForCaps,
  })

  useEffect(() => {
    if (!onPersistRegistration) {
      return
    }
    if (
      bookingOptionsItems.length === 0 ||
      !canEditOptionQuantities ||
      bookingOptionsSectionReadOnly
    ) {
      onPersistRegistration(null)
      return
    }
    onPersistRegistration({
      isDirty,
      isSaving: saving,
      save: handleSave,
    })
  }, [
    onPersistRegistration,
    bookingOptionsItems.length,
    canEditOptionQuantities,
    bookingOptionsSectionReadOnly,
    isDirty,
    saving,
    handleSave,
  ])

  const occurrenceCount = useMemo(
    () =>
      countRecurrenceOccurrences(booking.recurrenceRule, booking.startDate) ??
      undefined,
    [booking.recurrenceRule, booking.startDate]
  )

  if (bookingOptionsItems.length === 0) {
    return null
  }

  return (
    <>
      {isMaterialOwner ? (
        <BookingShowConsumableShortageAlert
          lines={ownerConsumableShortageLines}
        />
      ) : null}
      <BookingMaterialOptionsPicker
        options={bookingOptionsItems}
        value={mergedBookingOptionsValue}
        maxByOptionId={bookingOptionsMaxById}
        minByOptionId={bookingOptionsMinById}
        readOnly={optionsReadOnly}
        onChange={optionsReadOnly ? undefined : setBookingOptionsQtyLocal}
        omitReadOnlyChoiceCaption
        occurrenceCount={occurrenceCount}
      />
    </>
  )
}

export const BookingShowMaterialOptionsSection = memo(
  BookingShowMaterialOptionsSectionBase
)
