import { Box, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { bookingStatusPalette } from '@/utils/booking/bookingStatus'

import { BookingWhoAvatar, MaterialThumb } from './BookingWhoAvatar'
import {
  addDays,
  dayIndex,
  type PlanningBar,
  type PlanningRow,
} from './planningLayout'

export const LABEL_WIDTH = 220
const LANE_HEIGHT = 30

type Props = {
  rows: PlanningRow[]
  start: Date
  days: number
  dayWidth: number
  today: Date
  dragging: boolean
  onOpen: (bookingId: string, trigger: HTMLElement) => void
}

const barPalette = (bar: PlanningBar, today: Date) => {
  if (bar.occurrence?.returnedAt) {
    return bookingStatusPalette('returned')
  }
  const endDate = bar.occurrence?.endDate ?? bar.booking.endDate
  const pickedUpAt = bar.occurrence
    ? bar.occurrence.pickedUpAt
    : bar.booking.pickedUpAt
  const late =
    (bar.booking.status === 'confirmed' ||
      (bar.booking.status === 'counter_proposal' && Boolean(pickedUpAt))) &&
    dayIndex(today, new Date(endDate)) < 0
  return late ? 'red' : bookingStatusPalette(bar.booking.status)
}

/** The day header, a row per material and a bar per booking, within the laid out days. */
export const PlanningGrid = ({
  rows,
  start,
  days,
  dayWidth,
  today,
  dragging,
  onOpen,
}: Props) => {
  const { t, i18n } = useTranslation()
  const todayColumn = dayIndex(start, today)
  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'narrow',
    day: 'numeric',
  })
  const monthFormat = new Intl.DateTimeFormat(i18n.language, {
    month: 'short',
  })

  return (
    <Box position="relative" minW={`${LABEL_WIDTH + days * dayWidth}px`}>
      <Flex
        position="sticky"
        top={0}
        bg="bg.panel"
        borderBottomWidth="1px"
        borderColor="border.muted"
        zIndex={2}
      >
        <Box
          w={`${LABEL_WIDTH}px`}
          flexShrink={0}
          position="sticky"
          left={0}
          bg="bg.panel"
          zIndex={3}
        />
        {Array.from({ length: days }, (_, i) => {
          const date = addDays(start, i)
          const weekend = date.getDay() === 0 || date.getDay() === 6
          return (
            <Box
              key={date.toISOString()}
              w={`${dayWidth}px`}
              flexShrink={0}
              py={1}
              textAlign="center"
              fontSize="xs"
              color={i === todayColumn ? 'brand.fg' : 'fg.muted'}
              fontWeight={i === todayColumn ? 'bold' : 'normal'}
              bg={weekend ? 'bg.muted' : undefined}
              borderLeftWidth={date.getDate() === 1 ? '2px' : undefined}
              borderColor="border.emphasized"
              whiteSpace="nowrap"
              overflow="hidden"
            >
              {date.getDate() === 1 && dayWidth >= 32
                ? monthFormat.format(date)
                : dayFormat.format(date)}
            </Box>
          )
        })}
      </Flex>

      {rows.length === 0 ? (
        <Box
          position="sticky"
          left={0}
          w="min(100%, 40rem)"
          py={8}
          px={4}
          color="fg.muted"
        >
          <Text>{t('pooling.booking.listView.planning.empty')}</Text>
        </Box>
      ) : null}

      {rows.map((row) => (
        <Flex
          key={row.materialId}
          borderBottomWidth="1px"
          borderColor="border.muted"
        >
          <Box
            w={`${LABEL_WIDTH}px`}
            flexShrink={0}
            position="sticky"
            left={0}
            bg="bg.panel"
            zIndex={1}
            px={3}
            py={2}
            borderRightWidth="1px"
            borderColor="border.muted"
          >
            <Flex align="center" gap={2}>
              <MaterialThumb src={row.picture} size={28} />
              <Text fontSize="sm" fontWeight="medium" lineClamp={2}>
                {row.name}
              </Text>
            </Flex>
          </Box>
          <Box
            position="relative"
            flex={1}
            h={`${Math.max(1, row.lanes.length) * LANE_HEIGHT + 8}px`}
          >
            {todayColumn >= 0 && todayColumn < days ? (
              <Box
                position="absolute"
                top={0}
                bottom={0}
                left={`${todayColumn * dayWidth + dayWidth / 2}px`}
                borderLeftWidth="2px"
                borderColor="brand.400"
                opacity={0.6}
                aria-hidden
              />
            ) : null}
            {row.lanes.map((lane, laneIndex) =>
              lane.map((bar) => {
                const palette = barPalette(bar, today)
                const conflict = Boolean(bar.booking.hasAvailabilityConflict)
                const who =
                  bar.booking.circle?.name ?? bar.booking.user?.fullname ?? ''
                return (
                  <Box
                    as="button"
                    key={
                      bar.occurrence
                        ? `${bar.booking.id}:${bar.occurrence.id}`
                        : bar.booking.id
                    }
                    position="absolute"
                    top={`${laneIndex * LANE_HEIGHT + 4}px`}
                    left={`${bar.from * dayWidth + 2}px`}
                    w={`${(bar.to - bar.from + 1) * dayWidth - 4}px`}
                    h={`${LANE_HEIGHT - 6}px`}
                    display="flex"
                    alignItems="center"
                    gap={1.5}
                    px={1}
                    textAlign="left"
                    fontSize="xs"
                    fontWeight="medium"
                    overflow="hidden"
                    whiteSpace="nowrap"
                    bg={`${palette}.subtle`}
                    color={`${palette}.fg`}
                    borderWidth="2px"
                    borderStyle={conflict ? 'dashed' : 'solid'}
                    borderColor={conflict ? 'purple.500' : `${palette}.muted`}
                    borderLeftRadius={bar.clippedStart ? 0 : 'md'}
                    borderRightRadius={bar.clippedEnd ? 0 : 'md'}
                    title={who}
                    aria-label={t('pooling.booking.listView.planning.bar', {
                      name: row.name,
                      who,
                      status: t('pooling.booking.status', {
                        context: bar.booking.status,
                      }),
                      conflict: conflict
                        ? t('pooling.booking.listView.planning.conflict')
                        : '',
                    })}
                    onClick={(event) => {
                      if (dragging) return
                      onOpen(bar.booking.id, event.currentTarget as HTMLElement)
                    }}
                    _focusVisible={{
                      outline: '2px solid',
                      outlineColor: 'brand.400',
                    }}
                  >
                    <BookingWhoAvatar booking={bar.booking} />
                    <Text
                      as="span"
                      minW={0}
                      overflow="hidden"
                      textOverflow="ellipsis"
                    >
                      {who}
                      {bar.booking.requestedQuantity > 1
                        ? ` · ${bar.booking.requestedQuantity}`
                        : ''}
                    </Text>
                  </Box>
                )
              })
            )}
          </Box>
        </Flex>
      ))}
    </Box>
  )
}
