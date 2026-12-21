import {
  Box,
  Button,
  Flex,
  HStack,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarDays } from 'react-icons/lu'

import { SelectionModeSwitch } from '@/components/molecules/Booking/BookingFlow/SelectionModeSwitch'
import { SingleDayPanel } from '@/components/molecules/Booking/BookingFlow/SingleDayPanel'
import { SmartCalendar } from '@/components/molecules/Booking/SmartCalendar'
import { RecurrenceFields } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/RecurrenceFields'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { type MyBookingCalendarTabQuery } from '@/graphql/api/generated'

import { resolveDraftEndDate } from './bookingRescheduleUtils'
import { useBookingReschedule } from './useBookingReschedule'

type Booking = NonNullable<MyBookingCalendarTabQuery['materialBooking']>

type Props = {
  booking: Booking
  bookingIri: string
  locale: string
  isRecurringEnabled: boolean
  onSuccess: () => void
}

export const BookingReschedulePanel = ({
  booking,
  bookingIri,
  locale,
  isRecurringEnabled,
  onSuccess,
}: Props) => {
  const { t, i18n } = useTranslation()

  const {
    isOpen,
    isSaving,
    isHourly,
    hasHalfDayPeriod,
    opStart,
    opEnd,
    opSplit,
    draftStartDate,
    setDraftStartDate,
    draftEndDate,
    setDraftEndDate,
    draftIsRecurring,
    setDraftIsRecurring,
    draftConfig,
    setDraftConfig,
    draftStartTime,
    draftEndTime,
    dayShortcut,
    selectionMode,
    handleOpen,
    handleClose,
    handleSelectionModeChange,
    handleShortcutChange,
    handleHourRangeChange,
    handleTimesChange,
    handleSubmit,
    bookedDays,
    conflictDateKeys,
    recurringOkDateKeys,
    estimatedPriceInEuros,
    isPreviewLoading,
    quantity,
  } = useBookingReschedule({ booking, bookingIri, onSuccess })

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        colorPalette="brand"
        onClick={handleOpen}
        flexShrink={0}
      >
        <LuCalendarDays />
        {t('pooling.booking.reschedule.edit')}
      </Button>

      <DialogRoot
        open={isOpen}
        onOpenChange={(d) => {
          if (!d.open) handleClose()
        }}
        placement="center"
        scrollBehavior="inside"
      >
        <DialogContent maxW="780px">
          <DialogCloseTrigger />

          <DialogHeader pb={4} borderBottomWidth="1px">
            <HStack gap={3}>
              <Flex
                w={10}
                h={10}
                borderRadius="xl"
                bg="brand.500/15"
                color="brand.600"
                _dark={{ color: 'brand.fg' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <LuCalendarDays size={18} />
              </Flex>
              <DialogTitle fontSize="lg" fontWeight="bold">
                {t('pooling.booking.reschedule.title')}
              </DialogTitle>
            </HStack>
          </DialogHeader>

          <DialogBody py={5}>
            <VStack align="stretch" gap={5}>
              {isRecurringEnabled && (
                <NativeSelectRoot>
                  <NativeSelectField
                    value={draftIsRecurring ? 'recurring' : 'oneOff'}
                    onChange={(e) =>
                      setDraftIsRecurring(e.target.value === 'recurring')
                    }
                  >
                    <option value="oneOff">
                      {t('pooling.booking.recurrence.type.oneOff')}
                    </option>
                    <option value="recurring">
                      {t('pooling.booking.recurrence.type.recurring')}
                    </option>
                  </NativeSelectField>
                </NativeSelectRoot>
              )}

              {isHourly && (
                <SelectionModeSwitch
                  value={selectionMode}
                  onChange={handleSelectionModeChange}
                />
              )}

              <Box>
                <SmartCalendar
                  startDate={draftIsRecurring ? null : draftStartDate}
                  endDate={draftIsRecurring ? null : draftEndDate}
                  bookedDays={bookedDays}
                  conflictDateKeys={conflictDateKeys}
                  recurringOkDateKeys={recurringOkDateKeys}
                  onDatesChange={(start, end) => {
                    if (!start) return
                    setDraftStartDate(start)
                    setDraftEndDate(
                      resolveDraftEndDate(
                        selectionMode,
                        draftIsRecurring,
                        start,
                        end
                      )
                    )
                  }}
                  locale={locale}
                  readOnly={false}
                  initialViewDate={draftStartDate}
                  syncViewToInitialDate={false}
                  monthsShown={2}
                  showSelectEndDateHelp={selectionMode !== 'single'}
                />
              </Box>

              {selectionMode === 'single' && draftStartDate && (
                <Box bg="bg.subtle" borderRadius="xl" borderWidth="1px" p={3}>
                  <SingleDayPanel
                    dayShortcut={dayShortcut}
                    hasHalfDayPeriod={hasHalfDayPeriod}
                    isMorningFullyBlocked={false}
                    isAfternoonFullyBlocked={false}
                    isFullDayFullyBlocked={false}
                    opStart={opStart}
                    opEnd={opEnd}
                    opSplit={opSplit}
                    startTime={draftStartTime}
                    endTime={draftEndTime}
                    displayPeriods={[]}
                    effectiveHourAvailability={undefined}
                    requestedQuantity={quantity}
                    onShortcutChange={handleShortcutChange}
                    onHourRangeChange={handleHourRangeChange}
                    onTimesChange={handleTimesChange}
                  />
                </Box>
              )}

              {draftIsRecurring && (
                <Box bg="bg.subtle" borderRadius="xl" p={4} borderWidth="1px">
                  <RecurrenceFields
                    config={draftConfig}
                    onChange={setDraftConfig}
                    startDate={draftStartDate}
                    endDate={draftEndDate}
                    onStartDateChange={(newStart, newEnd) => {
                      setDraftStartDate(newStart)
                      setDraftEndDate(newEnd)
                    }}
                  />
                </Box>
              )}

              <HStack
                justify="space-between"
                p={3}
                bg="bg.subtle"
                borderRadius="lg"
              >
                <Text fontSize="sm" color="fg.muted">
                  {t('pooling.booking.reschedule.estimatedPrice')}
                </Text>
                {isPreviewLoading ? (
                  <Spinner size="sm" />
                ) : estimatedPriceInEuros != null ? (
                  <Text fontSize="sm" fontWeight="bold">
                    {moneyFormat(estimatedPriceInEuros, i18n.language)}
                  </Text>
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {t('pooling.booking.reschedule.noPrice')}
                  </Text>
                )}
              </HStack>
            </VStack>
          </DialogBody>

          <DialogFooter borderTopWidth="1px">
            <Button variant="outline" onClick={handleClose} disabled={isSaving}>
              {t('global:cancel')}
            </Button>
            <Button
              colorPalette="brand"
              onClick={handleSubmit}
              loading={isSaving}
              disabled={!draftEndDate}
              ml={3}
            >
              {t('pooling.booking.reschedule.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
}
