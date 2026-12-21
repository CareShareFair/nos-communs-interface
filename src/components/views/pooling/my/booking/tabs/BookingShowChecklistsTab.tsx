import { Badge, Box, Button, Flex, HStack, Text } from '@chakra-ui/react'
import React, { memo, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuClipboardCheck } from 'react-icons/lu'

import { BookingChecklistAccordions } from '@/components/views/pooling/my/booking/BookingChecklistAccordions/BookingChecklistAccordions'
import type { ChecklistItem } from '@/components/views/pooling/my/booking/BookingReturnChecklist/ChecklistItemRow'
import type { MyBookingChecklistsTabQuery } from '@/graphql/api/generated'

type Booking = NonNullable<MyBookingChecklistsTabQuery['materialBooking']>

type BookingShowChecklistsTabProps = {
  booking: Booking
  isOwner: boolean
}

type RawChecklistNode = NonNullable<
  NonNullable<NonNullable<Booking['returnChecklistItems']>['edges']>[number]
>['node']

function mapChecklistEdges(
  edges: ({ node?: RawChecklistNode | null } | null)[] | null | undefined
): ChecklistItem[] {
  return (edges ?? [])
    .map((e) => e?.node)
    .filter((node): node is NonNullable<RawChecklistNode> => node != null)
    .map((node) => ({
      id: node.id,
      label: node.label,
      description: node.description,
      position: node.position,
      checkedByBorrower: node.checkedByBorrower,
      validatedByOwner: node.validatedByOwner,
      checklistType: node.checklistType,
      itemType: node.itemType,
      required: node.required,
      textValue: node.textValue,
      files: (node.files?.edges ?? [])
        .map((e) => e?.node)
        .filter((f): f is NonNullable<typeof f> => f != null)
        .map((f) => ({
          id: f.id,
          contentUrl: f.contentUrl,
          mime: f.mime,
          originalName: f.originalName,
        })),
    }))
}

const BookingShowChecklistsTabBase = ({
  booking,
  isOwner,
}: BookingShowChecklistsTabProps) => {
  const { t, i18n } = useTranslation()
  const occurrences = useMemo(
    () =>
      (booking.occurrences ?? []).filter(
        (o): o is NonNullable<typeof o> => o != null
      ),
    [booking.occurrences]
  )
  const defaultOccurrenceId =
    booking.currentOccurrence?.id ?? occurrences[0]?.id ?? null
  const [selectedOccurrenceId, setSelectedOccurrenceId] = useState<
    string | null
  >(defaultOccurrenceId)

  const activeOccurrence = useMemo(
    () =>
      occurrences.find((o) => o.id === selectedOccurrenceId) ??
      occurrences.find((o) => o.id === defaultOccurrenceId) ??
      null,
    [occurrences, selectedOccurrenceId, defaultOccurrenceId]
  )

  const checklistItems = useMemo((): ChecklistItem[] => {
    const bookingItems = mapChecklistEdges(booking.returnChecklistItems?.edges)
    if (!activeOccurrence) {
      return bookingItems
    }
    const occurrenceItems = mapChecklistEdges(
      activeOccurrence.checklistItems?.edges
    )
    return [...bookingItems, ...occurrenceItems]
  }, [booking.returnChecklistItems?.edges, activeOccurrence])

  const dateFormat = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        day: 'numeric',
        month: 'short',
      }),
    [i18n.language]
  )

  return (
    <Box bg="bg.panel" borderWidth="2px" borderRadius="2xl" p={5}>
      <HStack gap={4} mb={occurrences.length > 0 ? 4 : 6}>
        <Flex
          w={12}
          h={12}
          borderRadius="xl"
          bg="purple.500/20"
          color="brand.fg"
          align="center"
          justify="center"
          flexShrink={0}
        >
          <LuClipboardCheck size={20} />
        </Flex>
        <Text fontSize="lg" fontWeight="bold">
          {t('pooling.booking.show.tabs.checklists')}
        </Text>
      </HStack>

      {occurrences.length > 0 ? (
        <HStack gap={2} wrap="wrap" mb={5}>
          {occurrences.map((occ) => {
            const isSelected = occ.id === activeOccurrence?.id
            const isCanceled = occ.status === 'canceled'
            return (
              <Button
                key={occ.id}
                size="xs"
                variant={isSelected ? 'solid' : 'outline'}
                colorPalette={
                  isCanceled ? 'red' : occ.returnedAt ? 'gray' : 'teal'
                }
                onClick={() => setSelectedOccurrenceId(occ.id)}
              >
                {t('pooling.booking.show.calendar.occurrenceLabel', {
                  position: occ.position,
                })}{' '}
                · {dateFormat.format(new Date(occ.startDate))}
                {occ.returnedAt ? (
                  <Badge size="xs" ml={1} colorPalette="green" variant="subtle">
                    {t('pooling.booking.show.calendar.statusReturned')}
                  </Badge>
                ) : occ.pickedUpAt ? (
                  <Badge size="xs" ml={1} colorPalette="brand" variant="subtle">
                    {t('pooling.booking.show.calendar.statusPickedUp')}
                  </Badge>
                ) : null}
              </Button>
            )
          })}
        </HStack>
      ) : null}

      {checklistItems.length === 0 ? (
        <Box py={8} textAlign="center">
          <Text color="fg.muted" fontSize="sm">
            {t('pooling.booking.show.tabs.checklistsEmpty')}
          </Text>
        </Box>
      ) : (
        <BookingChecklistAccordions
          bookingId={booking.id}
          items={checklistItems}
          isOwner={isOwner}
          gridLayout
        />
      )}
    </Box>
  )
}

export const BookingShowChecklistsTab = memo(BookingShowChecklistsTabBase)
