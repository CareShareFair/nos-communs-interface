import { Box, Combobox, Flex, Portal, Text } from '@chakra-ui/react'
import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import { describeSuggestion } from './suggestionDisplay'
import type { SuggestionItem } from './suggestions'

const T = 'pooling.search.v2.suggestions'

type Props = {
  items: SuggestionItem[]
  /** The empty field shows its rows under "recent" / "saved" headings. */
  grouped: boolean
  /** Full screen under the header, with a close button. */
  fullScreen: boolean
  onClose: () => void
}

/**
 * The floating positioner is pinned by floating-ui with inline styles; on a phone the list
 * takes the whole screen under the header instead (`!important` beats those inline styles).
 */
const FULL_SCREEN_POSITIONER = {
  position: 'fixed !important',
  top: 'var(--chakra-sizes-20) !important',
  left: '0 !important',
  right: '0 !important',
  bottom: '0 !important',
  transform: 'none !important',
  width: 'auto !important',
  minWidth: '0 !important',
} as const

const Row = ({ item }: { item: SuggestionItem }) => {
  const { t, i18n } = useTranslation()
  const { Icon, title, description, meta } = describeSuggestion(
    item,
    t,
    i18n.language
  )

  return (
    <Combobox.Item
      item={item}
      key={item.value}
      px={3}
      py={2.5}
      gap={3}
      alignItems="center"
      rounded="lg"
      cursor="pointer"
      _highlighted={{ bg: 'bg.muted' }}
    >
      <Flex
        as="span"
        flexShrink={0}
        boxSize={8}
        align="center"
        justify="center"
        rounded="md"
        bg={item.kind === 'category' ? 'brand.subtle' : 'bg.muted'}
        color={item.kind === 'category' ? 'brand.fg' : 'fg.muted'}
        aria-hidden
      >
        <Icon size={16} />
      </Flex>
      <Box as="span" flex="1" minW={0}>
        <Text as="span" display="block" fontWeight="semibold" truncate>
          {title}
        </Text>
        {description && (
          <Text
            as="span"
            display="block"
            textStyle="xs"
            color="fg.muted"
            truncate
          >
            {description}
          </Text>
        )}
      </Box>
      {meta && (
        <Text
          as="span"
          flexShrink={0}
          textStyle="sm"
          color="fg.muted"
          whiteSpace="nowrap"
        >
          {meta}
        </Text>
      )}
    </Combobox.Item>
  )
}

/** The listbox of the nav search field: one row per suggestion (see `describeSuggestion`). */
export const SuggestionsPanel = ({
  items,
  grouped,
  fullScreen,
  onClose,
}: Props) => {
  const { t } = useTranslation()

  const sections = grouped
    ? (['recent', 'saved'] as const)
        .map((kind) => ({
          kind,
          items: items.filter((item) => item.kind === kind),
        }))
        .filter((section) => section.items.length > 0)
    : null

  return (
    <Portal>
      <Combobox.Positioner
        css={fullScreen ? FULL_SCREEN_POSITIONER : undefined}
      >
        <Combobox.Content
          aria-label={t(`${T}.label`)}
          display="flex"
          flexDirection="column"
          p={fullScreen ? 3 : 2}
          gap={1}
          rounded={fullScreen ? 0 : '2xl'}
          boxShadow={fullScreen ? 'none' : 'xl'}
          h={fullScreen ? 'full' : undefined}
          maxH={fullScreen ? 'none' : '70vh'}
          overflowY="auto"
        >
          <Box flex="1" overflowY="auto" minH={0}>
            {sections
              ? sections.map((section) => (
                  <Combobox.ItemGroup key={section.kind} mb={2}>
                    <Combobox.ItemGroupLabel
                      textStyle="xs"
                      textTransform="uppercase"
                      letterSpacing="wide"
                      color="fg.muted"
                      px={3}
                      py={1}
                    >
                      {t(`${T}.${section.kind}`)}
                    </Combobox.ItemGroupLabel>
                    {section.items.map((item) => (
                      <Row key={item.value} item={item} />
                    ))}
                  </Combobox.ItemGroup>
                ))
              : items.map((item) => (
                  <Fragment key={item.value}>
                    {item.kind === 'query' && items.length > 1 && (
                      <Box
                        as="span"
                        display="block"
                        borderTopWidth="1px"
                        borderColor="border.muted"
                        my={1}
                      />
                    )}
                    <Row item={item} />
                  </Fragment>
                ))}
          </Box>
          {fullScreen && (
            <Button
              variant="outline"
              rounded="full"
              size="lg"
              w="full"
              flexShrink={0}
              onClick={onClose}
            >
              {t(`${T}.close`)}
            </Button>
          )}
        </Combobox.Content>
      </Combobox.Positioner>
    </Portal>
  )
}
