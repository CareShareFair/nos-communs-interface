import { Box, Flex, HStack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuX } from 'react-icons/lu'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import type { BookingScope } from '@/graphql/api/generated'

import {
  BOOKING_LIST_PERIODS,
  type BookingListPeriod,
  type BookingListPick,
  isBookingListPeriod,
} from './bookingListFilters'
import { BookingSearchBox } from './BookingSearchBox'
import type { BookingSearchShortcut } from './bookingSearchShortcuts'

type Props = {
  side: 'owner' | 'applicant'
  scopeVariables: {
    scope: BookingScope
    circleSlugs?: (string | null)[] | null
    slug?: string
  }
  search: string
  picks: BookingListPick[]
  period: BookingListPeriod
  onSearch: (words: string) => void
  onPick: (pick: BookingListPick) => void
  onShortcut: (shortcut: BookingSearchShortcut) => void
  onRemovePick: (pick: BookingListPick) => void
  onPeriod: (period: BookingListPeriod) => void
  onClear: () => void
}

/** Search, period, and what narrows the list as removable chips. */
export const BookingListToolbar = ({
  side,
  scopeVariables,
  search,
  picks,
  period,
  onSearch,
  onPick,
  onShortcut,
  onRemovePick,
  onPeriod,
  onClear,
}: Props) => {
  const { t } = useTranslation()
  const narrowed = picks.length > 0 || search.trim().length >= 2

  return (
    <Box>
      <Flex gap={3} wrap="wrap" align="center">
        <BookingSearchBox
          side={side}
          scopeVariables={scopeVariables}
          search={search}
          onSearch={onSearch}
          onPick={onPick}
          onShortcut={onShortcut}
        />
        <NativeSelectRoot size="md" w={{ base: 'full', sm: '13rem' }}>
          <NativeSelectField
            aria-label={t('pooling.booking.listView.period.label')}
            value={period}
            onChange={(event) => {
              const next = event.currentTarget.value
              if (isBookingListPeriod(next)) onPeriod(next)
            }}
            items={BOOKING_LIST_PERIODS.map((value) => ({
              value,
              label: t(`pooling.booking.listView.period.${value}`),
            }))}
          />
        </NativeSelectRoot>
      </Flex>
      {narrowed ? (
        <HStack gap={2} wrap="wrap" mt={3}>
          {search.trim().length >= 2 ? (
            <FilterChip
              label={t('pooling.booking.listView.search.words', {
                words: search.trim(),
              })}
              onRemove={() => onSearch('')}
              removeLabel={t('pooling.booking.listView.search.remove', {
                label: search.trim(),
              })}
            />
          ) : null}
          {picks.map((pick) => (
            <FilterChip
              key={`${pick.kind}-${pick.slug}`}
              label={`${t(`pooling.booking.listView.search.kind_${pick.kind}`)} : ${pick.label}`}
              onRemove={() => onRemovePick(pick)}
              removeLabel={t('pooling.booking.listView.search.remove', {
                label: pick.label,
              })}
            />
          ))}
          <Box
            as="button"
            fontSize="sm"
            color="fg.muted"
            textDecoration="underline"
            onClick={onClear}
          >
            {t('pooling.booking.listView.search.clearAll')}
          </Box>
        </HStack>
      ) : null}
    </Box>
  )
}

const FilterChip = ({
  label,
  onRemove,
  removeLabel,
}: {
  label: string
  onRemove: () => void
  removeLabel: string
}) => (
  <HStack
    gap={1}
    pl={3}
    pr={1}
    py={1}
    borderRadius="full"
    borderWidth="1px"
    borderColor="brand.400"
    bg="brand.subtle"
    fontSize="sm"
  >
    <Text>{label}</Text>
    <Box
      as="button"
      aria-label={removeLabel}
      onClick={onRemove}
      p={1}
      borderRadius="full"
      _hover={{ bg: 'bg.muted' }}
    >
      <LuX size={12} />
    </Box>
  </HStack>
)
