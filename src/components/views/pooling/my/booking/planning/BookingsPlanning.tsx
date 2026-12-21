import { Box, Flex, HStack, IconButton, Spinner, Text } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { bookingStatusPalette } from '@/utils/booking/bookingStatus'

import { LABEL_WIDTH, PlanningGrid } from './PlanningGrid'
import { addDays, buildPlanning } from './planningLayout'
import {
  type PlanningScopeVariables,
  usePlanningBookings,
} from './usePlanningBookings'
import { usePlanningScroll } from './usePlanningScroll'

/** How many weeks fit the screen: the width of a day. */
const ZOOM = { 2: 56, 4: 40, 8: 24 } as const
type Zoom = keyof typeof ZOOM

type Props = {
  scopeVariables: PlanningScopeVariables
  onOpen: (bookingId: string, trigger: HTMLElement) => void
}

/**
 * The bookings as a planning: one row per material, a bar per booking, overlapping bookings on
 * lanes, clashes (the API's hasAvailabilityConflict) dashed. Drag, the arrows or the keyboard
 * move along the days, as far as one likes: see usePlanningScroll.
 */
export const BookingsPlanning = ({ scopeVariables, onOpen }: Props) => {
  const { t, i18n } = useTranslation()
  const [zoom, setZoom] = useState<Zoom>(4)
  const dayWidth = ZOOM[zoom]
  const view = usePlanningScroll(dayWidth, LABEL_WIDTH)
  const { bookings, truncated, initialLoading, refreshing, error } =
    usePlanningBookings(scopeVariables, view.fetched.start, view.fetched.days)
  const today = useMemo(() => new Date(), [])
  const rows = useMemo(
    () => buildPlanning(bookings, view.range.start, view.range.days),
    [bookings, view.range]
  )
  const rangeFormat = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'short',
  })
  const firstDay = addDays(view.range.start, view.visible.first)
  const lastDay = addDays(firstDay, view.visible.count - 1)

  return (
    <Box>
      <Flex justify="space-between" align="center" gap={3} wrap="wrap" mb={3}>
        <HStack gap={2}>
          <Text fontWeight="semibold" aria-live="polite">
            {rangeFormat.format(firstDay)} – {rangeFormat.format(lastDay)}
          </Text>
          {initialLoading || refreshing ? <Spinner size="xs" /> : null}
        </HStack>
        <HStack gap={2}>
          <NativeSelectRoot size="sm" w="10rem">
            <NativeSelectField
              aria-label={t('pooling.booking.listView.planning.window')}
              value={String(zoom)}
              onChange={(event) => {
                view.keepFirstDay()
                setZoom(Number(event.currentTarget.value) as Zoom)
              }}
              items={Object.keys(ZOOM).map((w) => ({
                value: w,
                label: t('pooling.booking.listView.planning.weeks', {
                  count: Number(w),
                }),
              }))}
            />
          </NativeSelectRoot>
          <IconButton
            size="sm"
            variant="outline"
            aria-label={t('pooling.booking.listView.planning.previous')}
            onClick={() => view.scrollByWeeks(-1)}
          >
            <LuChevronLeft />
          </IconButton>
          <Button size="sm" variant="outline" onClick={view.goToday}>
            {t('pooling.booking.listView.planning.today')}
          </Button>
          <IconButton
            size="sm"
            variant="outline"
            aria-label={t('pooling.booking.listView.planning.next')}
            onClick={() => view.scrollByWeeks(1)}
          >
            <LuChevronRight />
          </IconButton>
        </HStack>
      </Flex>

      {error ? <Text mb={2}>{t('global:error')}</Text> : null}
      <Box
        ref={view.scroller}
        overflowX="auto"
        borderWidth="1px"
        borderColor="border.muted"
        borderRadius="xl"
        cursor={view.dragging ? 'grabbing' : 'grab'}
        userSelect={view.dragging ? 'none' : undefined}
        tabIndex={0}
        role="region"
        aria-label={t('pooling.booking.listView.planning.label')}
        css={{ scrollbarWidth: 'thin' }}
        onScroll={view.onScroll}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') view.scrollByWeeks(1)
          if (event.key === 'ArrowLeft') view.scrollByWeeks(-1)
        }}
        {...view.pointerHandlers}
      >
        <PlanningGrid
          rows={rows}
          start={view.range.start}
          days={view.range.days}
          dayWidth={dayWidth}
          today={today}
          dragging={view.dragging}
          onOpen={onOpen}
        />
      </Box>

      {truncated ? (
        <Text mt={2} fontSize="xs" color="fg.muted">
          {t('pooling.booking.listView.planning.truncated', {
            count: bookings.length,
          })}
        </Text>
      ) : null}
      <PlanningLegend />
    </Box>
  )
}

const PlanningLegend = () => {
  const { t } = useTranslation()
  return (
    <HStack gap={4} mt={3} fontSize="xs" color="fg.muted" wrap="wrap">
      {(['pending', 'confirmed', 'late'] as const).map((key) => {
        const palette = key === 'late' ? 'red' : bookingStatusPalette(key)
        return (
          <HStack key={key} gap={1}>
            <Box
              w={3}
              h={3}
              borderRadius="sm"
              bg={`${palette}.subtle`}
              borderWidth="2px"
              borderColor={`${palette}.muted`}
            />
            <Text>{t(`pooling.booking.listView.planning.legend.${key}`)}</Text>
          </HStack>
        )
      })}
      <HStack gap={1}>
        <Box
          w={3}
          h={3}
          borderRadius="sm"
          borderWidth="2px"
          borderStyle="dashed"
          borderColor="brand.500"
        />
        <Text>{t('pooling.booking.listView.planning.legend.conflict')}</Text>
      </HStack>
    </HStack>
  )
}
