import { Box, HStack, Image, Kbd, Stack, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPackage, LuSearch, LuZap } from 'react-icons/lu'

import { BookingStatusBadge } from '@/components/molecules/Booking/BookingStatusBadge'
import { Avatar } from '@/components/ui/avatar'
import { datePeriodText } from '@/utils/datePeriodText'

import {
  type BookingListPick,
  type BookingSuggestions,
  highlightParts,
  suggestionKey,
} from './bookingListFilters'
import type { BookingSearchShortcut } from './bookingSearchShortcuts'

export type SearchOption =
  | { type: 'words' }
  | { type: 'pick'; pick: BookingListPick }
  | { type: 'booking'; id: string }
  | { type: 'shortcut'; shortcut: BookingSearchShortcut }

export type SearchSection = {
  key: string
  title: string
  options: SearchOption[]
}

type Props = {
  listId: string
  optionId: (index: number) => string
  /** Index of the highlighted option among `flat`, -1 for none. */
  active: number
  /** Every option in keyboard order: the panel draws them in that order. */
  flat: SearchOption[]
  showShortcuts: boolean
  sections: SearchSection[]
  groups: BookingSuggestions
  /** The words typed, without the "@". */
  words: string
  /** The text as typed, shown in "Rechercher « … » partout". */
  text: string
  loading: boolean
  onChoose: (option: SearchOption) => void
}

/** A square tile holding an icon, where a suggestion has no picture of its own. */
const IconTile = ({ children }: { children: ReactNode }) => (
  <Box
    flexShrink={0}
    boxSize={8}
    borderRadius="md"
    bg="bg.muted"
    color="fg.muted"
    display="flex"
    alignItems="center"
    justifyContent="center"
    aria-hidden
  >
    {children}
  </Box>
)

/** The label with the searched words set off. */
const Highlighted = ({ label, words }: { label: string; words: string }) => (
  <>
    {highlightParts(label, words).map((part, i) =>
      part.hit ? (
        <Box
          as="mark"
          key={i}
          bg="transparent"
          color="brand.fg"
          fontWeight="bold"
        >
          {part.text}
        </Box>
      ) : (
        <span key={i}>{part.text}</span>
      )
    )}
  </>
)

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <Text
    px={3}
    pt={2}
    pb={1}
    fontSize="xs"
    fontWeight="bold"
    textTransform="uppercase"
    letterSpacing="wider"
    color="fg.subtle"
  >
    {children}
  </Text>
)

/**
 * The list under the search box: shortcuts while it is empty; then the words themselves, the
 * materials, people, communities and bookings that match, and the keys that drive it.
 */
export const BookingSearchPanel = ({
  listId,
  optionId,
  active,
  flat,
  showShortcuts,
  sections,
  groups,
  words,
  text,
  loading,
  onChoose,
}: Props) => {
  const { t, i18n } = useTranslation()
  const K = 'pooling.booking.listView.search'

  const row = (option: SearchOption, content: ReactNode, hint: string) => {
    const i = flat.indexOf(option)
    return (
      <Box
        key={i}
        id={optionId(i)}
        role="option"
        aria-selected={active === i}
        display="flex"
        alignItems="center"
        gap={3}
        px={3}
        py={2}
        borderRadius="lg"
        cursor="pointer"
        bg={active === i ? 'bg.emphasized' : undefined}
        _hover={{ bg: 'bg.muted' }}
        // Keeps the focus in the input, so blur does not close the list first.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onChoose(option)}
      >
        {content}
        <Text fontSize="xs" color="fg.subtle" flexShrink={0} aria-hidden>
          {hint}
        </Text>
      </Box>
    )
  }

  const pickRow = (option: Extract<SearchOption, { type: 'pick' }>) => {
    const { pick } = option
    const detail = groups.details[suggestionKey(pick)]
    const count = t(`${K}.bookingCount`, { count: detail?.count ?? 1 })
    return row(
      option,
      <>
        {pick.kind === 'material' ? (
          detail?.image ? (
            <Image
              src={detail.image}
              alt=""
              boxSize={8}
              flexShrink={0}
              borderRadius="md"
              objectFit="cover"
              bg="white"
            />
          ) : (
            <IconTile>
              <LuPackage />
            </IconTile>
          )
        ) : (
          <Avatar
            aria-hidden
            name={pick.label}
            src={detail?.image}
            size="xs"
            flexShrink={0}
            borderRadius={pick.kind === 'circle' ? 'md' : 'full'}
          />
        )}
        <Box flex={1} minW={0}>
          <Text fontSize="sm" lineClamp={1}>
            <Highlighted label={pick.label} words={words} />
          </Text>
          <Text fontSize="xs" color="fg.muted" lineClamp={1}>
            {detail?.sub ? `${detail.sub} · ${count}` : count}
          </Text>
        </Box>
      </>,
      t(`${K}.filter`)
    )
  }

  const bookingRow = (option: Extract<SearchOption, { type: 'booking' }>) => {
    const booking = groups.bookings.find((b) => b.id === option.id)
    if (!booking) return null
    return row(
      option,
      <>
        <Box flex={1} minW={0}>
          <Text fontSize="sm" lineClamp={1}>
            <Highlighted label={booking.label} words={words} />
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {datePeriodText(
              booking.startDate,
              booking.endDate,
              t,
              i18n.language
            )}
          </Text>
        </Box>
        <BookingStatusBadge status={booking.status} size="sm" />
      </>,
      t(`${K}.open`)
    )
  }

  return (
    <Box
      id={listId}
      role="listbox"
      aria-label={t(`${K}.suggestions`)}
      position="absolute"
      zIndex="dropdown"
      top="calc(100% + 4px)"
      left={0}
      right={0}
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border.emphasized"
      borderRadius="xl"
      boxShadow="lg"
      overflow="hidden"
    >
      <Box p={2} maxH="24rem" overflowY="auto">
        {showShortcuts ? (
          <Box role="group" aria-label={t(`${K}.shortcut.title`)}>
            <SectionTitle>{t(`${K}.shortcut.title`)}</SectionTitle>
            {flat.map((option) =>
              option.type === 'shortcut'
                ? row(
                    option,
                    <>
                      <IconTile>
                        <LuZap />
                      </IconTile>
                      <Box flex={1} minW={0}>
                        <Text fontSize="sm" fontWeight="medium">
                          {t(`${K}.shortcut.${option.shortcut.key}.label`)}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                          {t(`${K}.shortcut.${option.shortcut.key}.sub`)}
                        </Text>
                      </Box>
                    </>,
                    t(`${K}.shortcut.apply`)
                  )
                : null
            )}
          </Box>
        ) : (
          <Stack gap={0}>
            {flat[0]?.type === 'words'
              ? row(
                  flat[0],
                  <>
                    <IconTile>
                      <LuSearch />
                    </IconTile>
                    <Box flex={1} minW={0}>
                      <Text fontSize="sm" fontWeight="medium" lineClamp={1}>
                        {t(`${K}.everywhere`, { words: text.trim() })}
                      </Text>
                      <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                        {t(`${K}.everywhereSub`)}
                      </Text>
                    </Box>
                  </>,
                  t(`${K}.enterKey`)
                )
              : null}
            {sections.length === 0 ? (
              <Text px={3} py={2} fontSize="sm" color="fg.muted">
                {loading ? t(`${K}.loading`) : t(`${K}.none`)}
              </Text>
            ) : (
              sections.map((section) => (
                <Box key={section.key} role="group" aria-label={section.title}>
                  <SectionTitle>{section.title}</SectionTitle>
                  {section.options.map((option) =>
                    option.type === 'pick'
                      ? pickRow(option)
                      : option.type === 'booking'
                        ? bookingRow(option)
                        : null
                  )}
                </Box>
              ))
            )}
          </Stack>
        )}
      </Box>
      {/* How the list is driven: for sighted keyboard users, the combobox says it otherwise. */}
      <HStack
        gap={4}
        px={4}
        py={2}
        borderTopWidth="1px"
        borderColor="border.muted"
        fontSize="xs"
        color="fg.muted"
        wrap="wrap"
        aria-hidden
        display={{ base: 'none', md: 'flex' }}
      >
        <HStack gap={1}>
          <Kbd size="sm" colorPalette="gray">
            ↑
          </Kbd>
          <Kbd size="sm" colorPalette="gray">
            ↓
          </Kbd>
          <Text>{t(`${K}.keys.navigate`)}</Text>
        </HStack>
        <HStack gap={1}>
          <Kbd size="sm" colorPalette="gray">
            {t(`${K}.enterKey`)}
          </Kbd>
          <Text>{t(`${K}.keys.choose`)}</Text>
        </HStack>
        <HStack gap={1}>
          <Kbd size="sm" colorPalette="gray">
            {t(`${K}.escapeKey`)}
          </Kbd>
          <Text>{t(`${K}.keys.close`)}</Text>
        </HStack>
        <HStack gap={1}>
          <Kbd size="sm" colorPalette="gray">
            @
          </Kbd>
          <Text>{t(`${K}.keys.person`)}</Text>
        </HStack>
      </HStack>
    </Box>
  )
}
