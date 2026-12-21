import { Flex, HStack, Stack, Text } from '@chakra-ui/react'

import { ResultPill, type ResultPillTone } from './ResultPill'

/**
 * A space between two pieces of text: never drawn between flex items, it keeps their words
 * apart in the text of the row (what an accessibility audit compares to the row's name).
 */
const SPACE = ' '

type Props = {
  name: string | undefined
  priceLabel: string | null
  /** "Owner · city". */
  owner: string
  /** "via <circle>", when the price shown is not the owner's. */
  via: string | null
  highlightLabel: string | null
  availableLabel: string | null
  availableTone: ResultPillTone
  /** "2 pickup places", when the units are spread over several. */
  placesLabel?: string | null
  distanceLabel: string | null
}

/**
 * The text column of a result row: its name, then the details around it — first in the row's
 * markup, second column on screen. The details are hidden from assistive technologies: the
 * row's link says them all in its name (`SearchResultRow`), in this order.
 */
export const ResultRowText = ({
  name,
  priceLabel,
  owner,
  via,
  highlightLabel,
  availableLabel,
  availableTone,
  placesLabel = null,
  distanceLabel,
}: Props) => (
  <Stack as="span" gridColumn="2" gridRow="1" gap={1} minW={0} py={0.5}>
    <Flex
      as="span"
      direction={{ base: 'row', md: 'column' }}
      justify="space-between"
      align={{ base: 'baseline', md: 'stretch' }}
      gap={{ base: 2, md: 0.5 }}
    >
      <Text
        as="span"
        fontWeight="bold"
        textStyle={{ base: 'sm', md: 'md' }}
        lineHeight="1.25"
        lineClamp={2}
      >
        {name}
      </Text>
      {SPACE}
      {priceLabel && (
        <Text
          as="span"
          aria-hidden
          fontWeight="bold"
          textStyle="sm"
          color="brand.fg"
          whiteSpace="nowrap"
        >
          {priceLabel}
        </Text>
      )}
    </Flex>
    {SPACE}
    {owner && (
      <Text as="span" aria-hidden textStyle="sm" color="fg.muted" lineClamp={2}>
        {owner}
      </Text>
    )}
    {SPACE}
    {via && (
      <Text
        as="span"
        aria-hidden
        data-testid="search-result-via"
        textStyle="xs"
        color="fg.muted"
        overflowWrap="anywhere"
      >
        {via}
      </Text>
    )}
    {SPACE}
    {(highlightLabel || availableLabel || placesLabel || distanceLabel) && (
      <HStack as="span" aria-hidden gap={1.5} wrap="wrap" mt="auto" pt={1}>
        {highlightLabel && (
          <ResultPill tone="brand">{highlightLabel}</ResultPill>
        )}
        {SPACE}
        {availableLabel && (
          <ResultPill tone={availableTone} testId="search-result-availability">
            {availableLabel}
          </ResultPill>
        )}
        {SPACE}
        {placesLabel && (
          <ResultPill tone="muted" testId="search-result-places">
            {placesLabel}
          </ResultPill>
        )}
        {SPACE}
        {distanceLabel && (
          <ResultPill tone="neutral">{distanceLabel}</ResultPill>
        )}
      </HStack>
    )}
  </Stack>
)
