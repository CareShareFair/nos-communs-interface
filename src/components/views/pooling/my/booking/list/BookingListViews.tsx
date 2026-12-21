import { Box, Grid, HStack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { MyBookingsCountsQuery } from '@/graphql/api/generated'

import {
  BOOKING_LIST_VIEWS,
  type BookingListView,
  COUNTER_VIEWS,
} from './bookingListViews'

type Counts = Partial<Record<BookingListView, number>>

export function countsFromQuery(
  data: MyBookingsCountsQuery | undefined
): Counts {
  if (!data) return {}
  return {
    all: data.all?.totalCount,
    requests: data.requests?.totalCount,
    pickups: data.pickups?.totalCount,
    ongoing: data.ongoing?.totalCount,
    late: data.late?.totalCount,
    upcoming: data.upcoming?.totalCount,
    finished: data.finished?.totalCount,
  }
}

// What deserves the eye: a late return, then what is to do today.
const COUNTER_TONE: Partial<Record<BookingListView, string>> = {
  late: 'orange',
  pickups: 'blue',
  requests: 'yellow',
}

type Props = {
  side: 'owner' | 'applicant'
  /** The view shown, none while the planning is. */
  view: BookingListView | undefined
  counts: Counts
  onPick: (view: BookingListView) => void
}

/** The counters above the list, each a shortcut to its view. */
export const BookingListCounters = ({ side, view, counts, onPick }: Props) => {
  const { t } = useTranslation()

  return (
    <Grid
      templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
      gap={{ base: 2, md: 3 }}
    >
      {COUNTER_VIEWS[side].map((key) => {
        const count = counts[key]
        const tone = count ? COUNTER_TONE[key] : undefined
        const active = view === key
        return (
          <Box
            as="button"
            key={key}
            onClick={() => onPick(key)}
            aria-pressed={active}
            textAlign="left"
            borderWidth="1px"
            borderColor={
              active ? 'brand.400' : tone ? `${tone}.muted` : 'border.muted'
            }
            borderRadius="xl"
            px={{ base: 3, md: 4 }}
            py={{ base: 2, md: 3 }}
            bg={active ? 'brand.subtle' : 'bg.panel'}
            _hover={{ borderColor: 'border.emphasized' }}
            _focusVisible={{ outline: '2px solid', outlineColor: 'brand.400' }}
          >
            <Text fontSize="xs" color="fg.muted" fontWeight="semibold">
              {t(`pooling.booking.listView.counter.${side}.${key}`)}
            </Text>
            <Text
              fontSize={{ base: 'xl', md: '2xl' }}
              fontWeight="bold"
              color={tone ? `${tone}.fg` : 'fg'}
            >
              {count ?? '–'}
            </Text>
          </Box>
        )
      })}
    </Grid>
  )
}

/** The views as chips, each with its count; the counters' views included. */
export const BookingListChips = ({ side, view, counts, onPick }: Props) => {
  const { t } = useTranslation()

  return (
    <HStack
      gap={2}
      overflowX="auto"
      pb={1}
      css={{
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
      role="group"
      aria-label={t('pooling.booking.listView.viewsLabel')}
    >
      {BOOKING_LIST_VIEWS.map((key) => {
        const active = view === key
        const count = counts[key]
        return (
          <Box
            as="button"
            key={key}
            onClick={() => onPick(key)}
            aria-pressed={active}
            flexShrink={0}
            display="inline-flex"
            alignItems="center"
            gap={2}
            px={3}
            py={1.5}
            borderRadius="full"
            borderWidth="1px"
            fontSize="sm"
            fontWeight="medium"
            borderColor={active ? 'brand.400' : 'border.emphasized'}
            bg={active ? 'brand.400' : 'transparent'}
            color={active ? 'gray.900' : 'fg'}
            _focusVisible={{ outline: '2px solid', outlineColor: 'brand.400' }}
          >
            {t(`pooling.booking.listView.view.${side}.${key}`)}
            {count !== undefined ? (
              <Box
                as="span"
                px={1.5}
                borderRadius="full"
                fontSize="xs"
                bg={active ? 'blackAlpha.200' : 'bg.muted'}
              >
                {count}
              </Box>
            ) : null}
          </Box>
        )
      })}
    </HStack>
  )
}
