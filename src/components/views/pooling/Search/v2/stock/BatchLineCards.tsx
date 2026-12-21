import { Box, chakra, Flex, Image, List, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCircleAlert } from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import {
  getMaterialThumbnailImageFitProps,
  useImagePlaceholder,
} from '@/utils/image'

import {
  BATCH_KEY,
  type BatchBookingLine,
  batchLineLabel,
  lineQuantity,
} from './batchBooking'
import {
  type BatchLineDetails,
  type BatchLineDetailsOf,
  lineHasPanel,
  lineIncomplete,
  lineNeedsVariants,
  variantLinesSummary,
} from './batchLineDetails'

type Props = {
  lines: BatchBookingLine[]
  detailsOf: BatchLineDetailsOf
  /** A card with variants or options to see opens its panel. */
  onPick: (line: BatchBookingLine) => void
}

/** The size of the material's picture. */
const PICTURE = '12'

/**
 * The requests of the batch as micro-cards in a row that wraps (COM-281): the material's
 * picture with the units asked over it and the logo or avatar of who lends it in its corner,
 * the material's name on one line, then what the line still needs. A card whose material has
 * variants to compose, or options to know of, is a button that opens the line's panel; it says
 * "To complete" until the composition is chosen, and "Options to choose on its page" when the
 * material offers options, which the batch does not take.
 */
export const BatchLineCards = ({ lines, detailsOf, onPick }: Props) => {
  const { t } = useTranslation()
  const placeholder = useImagePlaceholder()

  return (
    <List.Root
      as="ul"
      listStyleType="none"
      // The list's recipe stacks its items: a row that wraps instead.
      display="flex"
      flexDirection="row"
      flexWrap="wrap"
      gap={2}
      m={0}
      p={0}
      aria-label={t(`${BATCH_KEY}.confirm.lines`)}
    >
      {lines.map((line) => (
        <BatchLineCard
          key={line.materialId}
          line={line}
          details={detailsOf.get(line.materialId)}
          placeholder={placeholder}
          onPick={onPick}
        />
      ))}
    </List.Root>
  )
}

type CardProps = {
  line: BatchBookingLine
  details: BatchLineDetails | undefined
  placeholder: string
  onPick: (line: BatchBookingLine) => void
}

const BatchLineCard = ({ line, details, placeholder, onPick }: CardProps) => {
  const { t } = useTranslation()
  const incomplete = lineIncomplete(line, details)
  const chosen = variantLinesSummary(line.variantLines)
  const interactive = lineHasPanel(details)
  const src = line.cover ?? placeholder
  const status = incomplete
    ? t(`${BATCH_KEY}.confirm.card.toComplete`)
    : chosen || null
  // The batch does not take options: the card says so, whatever the variants say.
  const optionsNote = details?.hasOptions
    ? t(`${BATCH_KEY}.confirm.card.options`)
    : null
  const notes = [status, optionsNote].filter(Boolean).join(' · ')
  const action = lineNeedsVariants(details)
    ? t(`${BATCH_KEY}.confirm.card.chooseVariants`, { name: line.name })
    : t(`${BATCH_KEY}.confirm.card.seeOptions`, { name: line.name })

  const content = (
    <Flex
      align="center"
      gap={2.5}
      ps={2}
      pe={3}
      py={2}
      rounded="xl"
      borderWidth="2px"
      borderColor={incomplete ? 'orange.emphasized' : 'border'}
      bg="bg.panel"
      color="fg"
      textAlign="start"
      maxW="100%"
      transition="border-color 0.15s, box-shadow 0.15s"
      _hover={interactive ? { borderColor: 'fg', boxShadow: 'sm' } : undefined}
    >
      <Box position="relative" flexShrink={0} w={PICTURE} h={PICTURE}>
        <Image
          src={src}
          // Decorative: the card names the material.
          alt=""
          w="full"
          h="full"
          rounded="lg"
          bg="bg.muted"
          {...getMaterialThumbnailImageFitProps(src)}
        />
        <Box
          as="span"
          aria-hidden
          position="absolute"
          top="-1.5"
          insetEnd="-1.5"
          minW="5"
          h="5"
          px="1"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          rounded="full"
          bg="fg"
          color="bg"
          fontSize="xs"
          lineHeight="1"
          fontWeight="bold"
          borderWidth="2px"
          borderColor="bg.panel"
          data-testid="batch-line-count"
        >
          {lineQuantity(line)}
        </Box>
        <Avatar
          aria-hidden
          name={line.owner.label}
          src={line.owner.src ?? undefined}
          size="2xs"
          position="absolute"
          bottom="-1"
          insetEnd="-1"
          bg="bg.emphasized"
          color="fg"
          fontWeight="bold"
          borderWidth="2px"
          borderColor="bg.panel"
          data-testid="batch-line-owner"
        />
      </Box>
      <Stack gap={0} minW={0} maxW="56">
        <Text fontWeight="bold" textStyle="sm" lineClamp={1}>
          {line.name}
        </Text>
        <Text textStyle="xs" color="fg.muted" lineClamp={1}>
          {line.owner.label}
        </Text>
        {status && (
          <Text
            textStyle="xs"
            fontWeight={incomplete ? 'bold' : 'medium'}
            color={incomplete ? 'orange.fg' : 'fg.muted'}
            display="flex"
            alignItems="center"
            gap={1}
            data-testid="batch-line-status"
          >
            {incomplete && (
              <Box as="span" flexShrink={0} display="inline-flex">
                <LuCircleAlert aria-hidden size={12} />
              </Box>
            )}
            {/* The clamp needs a block of its own: a flex display would undo it. */}
            <Box as="span" minW={0} lineClamp={1}>
              {status}
            </Box>
          </Text>
        )}
        {optionsNote && (
          <Text
            textStyle="xs"
            color="fg.muted"
            lineClamp={1}
            data-testid="batch-line-options-note"
          >
            {optionsNote}
          </Text>
        )}
      </Stack>
    </Flex>
  )

  return (
    <List.Item
      data-material={line.materialId}
      data-incomplete={incomplete || undefined}
      maxW="100%"
    >
      {interactive ? (
        <chakra.button
          type="button"
          display="block"
          maxW="100%"
          cursor="pointer"
          rounded="xl"
          aria-label={`${action} — ${batchLineLabel(line)}${notes ? ` · ${notes}` : ''}`}
          onClick={() => onPick(line)}
        >
          {content}
        </chakra.button>
      ) : (
        <Box title={batchLineLabel(line)}>
          <Box as="span" srOnly>
            {batchLineLabel(line)}
          </Box>
          <Box aria-hidden>{content}</Box>
        </Box>
      )}
    </List.Item>
  )
}
