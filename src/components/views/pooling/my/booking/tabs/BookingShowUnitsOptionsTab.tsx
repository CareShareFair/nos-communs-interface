import {
  Button,
  Flex,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react'
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBoxes, LuPackage, LuPackageX, LuSave } from 'react-icons/lu'

import { StepperInput } from '@/components/ui/stepper-input'
import { BookingShowMaterialOptionsSection } from '@/components/views/pooling/my/booking/BookingShowMaterialOptionsSection'
import type { MyBookingQuery } from '@/graphql/api/generated'

import { BookingInstancesTable } from './BookingInstancesTable'
import { BookingInstanceSwapDialog } from './BookingInstanceSwapDialog'
import { BookingTabCard } from './BookingTabCard'
import { type Booking, useBookingUnitsOptions } from './useBookingUnitsOptions'
import { BookingVariantLinesCard } from './variants/BookingVariantLinesCard'

type BookingShowUnitsOptionsTabProps = {
  booking: Booking
  startDate: string
  endDate: string
  materialThumbnailUrl: string | null
  bookingIri: string
  isOwner: boolean
  /** Shown in the variant adjustment note (owner side). */
  borrowerName?: string
}

const BookingShowUnitsOptionsTabBase = ({
  booking,
  startDate,
  endDate,
  materialThumbnailUrl,
  bookingIri,
  isOwner,
  borrowerName = '',
}: BookingShowUnitsOptionsTabProps) => {
  const { t } = useTranslation()

  const units = useBookingUnitsOptions({ booking, bookingIri, isOwner })
  const {
    maxRequestedQty,
    canEditQuantity,
    displayQuantity,
    setEditedQuantity,
    hasVariantLines,
    registerOptionsPersist,
    showUnifiedSave,
    unifiedSaveLoading,
    handleUnifiedSave,
    hasUnits,
    hasOptions,
    canManageInstances,
    hasInstanceChanges,
    handleSaveInstances,
    isSavingInstances,
  } = units

  const bookingForOptions = useMemo(
    () =>
      ({ ...booking, startDate, endDate }) as unknown as NonNullable<
        MyBookingQuery['materialBooking']
      >,
    [booking, startDate, endDate]
  )

  const unitsLabel = (count: number) =>
    t('pooling.booking.instances.unitsLabel', { count })

  const quantityRow = canEditQuantity ? (
    <HStack gap={3} wrap="wrap">
      <StepperInput
        min={1}
        max={maxRequestedQty}
        value={String(displayQuantity)}
        onValueChange={(d) => {
          const v = Number.isNaN(d.valueAsNumber) ? 1 : d.valueAsNumber
          setEditedQuantity(
            Math.max(1, Math.min(maxRequestedQty, Math.round(v)))
          )
        }}
        aria-label={t('pooling.booking.instances.quantityLabel')}
      />
      <Text fontSize="sm" color="fg.muted">
        {unitsLabel(displayQuantity)}
      </Text>
      <Text fontSize="sm" color="fg.muted">
        {t('pooling.booking.instances.quantityMax', {
          count: maxRequestedQty,
        })}
      </Text>
    </HStack>
  ) : (
    <HStack gap={2}>
      <Text fontSize="xl" fontWeight="semibold">
        {displayQuantity}
      </Text>
      <Text fontSize="sm" color="fg.muted">
        {unitsLabel(displayQuantity)}
      </Text>
    </HStack>
  )

  return (
    <VStack align="stretch" gap={6}>
      {hasVariantLines && (
        <BookingVariantLinesCard
          booking={booking}
          isOwner={isOwner}
          startDate={startDate}
          endDate={endDate}
          borrowerName={borrowerName}
        />
      )}

      <SimpleGrid
        columns={{ base: 1, lg: hasUnits ? 2 : 1 }}
        gap={4}
        alignItems="start"
      >
        {hasUnits && (
          <BookingTabCard
            icon={<LuBoxes />}
            iconBg="blue.subtle"
            iconColor="brand.fg"
            title={t('pooling.booking.instances.title')}
            subtitle={
              // The whole-material availability is meaningless per combination.
              hasVariantLines
                ? undefined
                : t('pooling.booking.instances.availableSubtitle', {
                    count: displayQuantity,
                    max: maxRequestedQty,
                  })
            }
          >
            {quantityRow}

            <BookingInstancesTable
              {...units}
              booking={booking}
              materialThumbnailUrl={materialThumbnailUrl}
            />

            {canManageInstances && hasInstanceChanges && (
              <Flex justify="flex-end">
                <Button
                  size="sm"
                  colorPalette="brand"
                  onClick={handleSaveInstances}
                  loading={isSavingInstances}
                >
                  <LuSave />
                  {t('pooling.booking.instances.save')}
                </Button>
              </Flex>
            )}
          </BookingTabCard>
        )}

        <BookingTabCard
          icon={<LuPackage />}
          iconBg="yellow.subtle"
          iconColor="yellow.fg"
          title={t('pooling.booking.addons.cardTitle')}
        >
          {hasOptions ? (
            <BookingShowMaterialOptionsSection
              booking={bookingForOptions}
              bookingIri={bookingIri}
              canEditOptionQuantities={isOwner}
              isMaterialOwner={isOwner}
              requestedUnitCountForCaps={displayQuantity}
              onPersistRegistration={registerOptionsPersist}
            />
          ) : (
            <VStack align="center" gap={3} py={4} color="fg.subtle">
              <LuPackageX size={32} />
              <VStack align="center" gap={1}>
                <Text fontSize="sm" fontWeight="medium">
                  {t('pooling.booking.addons.emptyTitle')}
                </Text>
                <Text fontSize="xs" textAlign="center">
                  {t('pooling.booking.addons.emptyDescription')}
                </Text>
              </VStack>
            </VStack>
          )}
        </BookingTabCard>
      </SimpleGrid>

      {showUnifiedSave && (
        <Flex justify="flex-end">
          <Button
            size="sm"
            colorPalette="brand"
            loading={unifiedSaveLoading}
            onClick={() => void handleUnifiedSave()}
          >
            <LuSave />
            {t('pooling.booking.instances.save')}
          </Button>
        </Flex>
      )}

      <BookingInstanceSwapDialog {...units} />
    </VStack>
  )
}

export const BookingShowUnitsOptionsTab = memo(BookingShowUnitsOptionsTabBase)
