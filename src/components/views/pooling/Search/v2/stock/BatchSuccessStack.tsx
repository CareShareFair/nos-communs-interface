import { Box, HStack, Stack, Text } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronUp } from 'react-icons/lu'

import { BookingCard } from '@/components/molecules/Cards/BookingCard/BookingCard'
import { Button } from '@/components/ui/button'
import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'
import { Link } from '@/routing'
import { useConfettiOnMount } from '@/utils/confetti/useConfettiOnMount'

import { BATCH_KEY } from './batchBooking'

type Props = {
  cards: BookingTable__MaterialBookingFragment[]
  /** The bookings space of the context: "Mes réservations" or the community's. */
  bookingsPath: string
  /** The community the requests were made for; null: the person's own name. */
  borrowerName: string | null
  /** The toast is left: dismiss it. */
  onNavigate: () => void
  withConfetti?: boolean
}

/**
 * The cards behind the first one, back to front: each higher and turned the other way, so
 * that their top edges show above the first card like the cards of a pile. Their sides stay
 * within the toast, which clips what sticks out.
 */
const GHOSTS = [
  { id: 'back', y: '-26px', x: '6px', rotate: '3deg', inset: '3' },
  { id: 'front', y: '-13px', x: '-4px', rotate: '-2.5deg', inset: '2' },
] as const

/** Room above the first card for the ghosts to show. */
const PILE_TOP = '8'

/**
 * The requests a batch sent, as a pile of {@link BookingCard}s in a toast (COM-281): the first
 * request in front, the next ones peeking out behind it, the count on its corner, then a bar
 * with "Show the N" — which lays the pile out, one card under the other — and the link to the
 * bookings space where they all are. The card is the toast, edge to edge, as after a single
 * request; confetti on mount, as after a single request too.
 */
export const BatchSuccessStack = ({
  cards,
  bookingsPath,
  borrowerName,
  onNavigate,
  withConfetti = true,
}: Props) => {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  useConfettiOnMount(withConfetti)
  const count = cards.length
  // One ghost per request behind the first, two at most: the front one for two requests.
  const ghosts = expanded
    ? []
    : GHOSTS.slice(Math.max(0, GHOSTS.length - (count - 1)))
  const piled = ghosts.length > 0

  return (
    <motion.div
      style={{ width: '100%' }}
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
    >
      <Stack
        gap={2}
        color="fg"
        data-testid="batch-success"
        data-expanded={expanded}
      >
        <Box position="relative" pt={piled ? PILE_TOP : 0}>
          {ghosts.map((ghost) => (
            <Box
              key={ghost.id}
              aria-hidden
              position="absolute"
              insetX={ghost.inset}
              top={PILE_TOP}
              bottom={0}
              rounded="2xl"
              bg="bg.panel"
              borderWidth="1px"
              borderColor="border.emphasized"
              boxShadow="lg"
              overflow="hidden"
              transform={`translate(${ghost.x}, ${ghost.y}) rotate(${ghost.rotate})`}
              data-testid="batch-success-ghost"
            >
              {/* The picture strip of a card, as the one in front has. */}
              <Box h="24" bg="bg.emphasized" />
            </Box>
          ))}
          <Stack
            position="relative"
            gap={3}
            maxH={expanded ? '60vh' : undefined}
            overflowY={expanded ? 'auto' : undefined}
            pe={expanded ? 1 : 0}
          >
            {(expanded ? cards : cards.slice(0, 1)).map((card) => (
              <BookingCard
                key={card.id}
                booking={card}
                wholeCardLinksToBookingDetail
                onWholeCardLinkClick={onNavigate}
              />
            ))}
          </Stack>
          {piled && (
            <Box
              as="span"
              aria-hidden
              position="absolute"
              top={`calc(var(--chakra-spacing-${PILE_TOP}) - var(--chakra-spacing-2))`}
              // Clear of the toast's close button, which holds the top-right corner.
              insetEnd={10}
              zIndex={1}
              minW="8"
              h="8"
              px="2"
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              rounded="full"
              bg="fg"
              color="bg"
              fontSize="sm"
              fontWeight="bold"
              borderWidth="2px"
              borderColor="bg.panel"
              boxShadow="md"
              data-testid="batch-success-count"
            >
              {count}
            </Box>
          )}
        </Box>

        <Stack
          gap={1}
          px={3}
          py={2}
          rounded="xl"
          bg="bg.panel"
          borderWidth="1px"
          borderColor="border"
          boxShadow="md"
        >
          <HStack justify="space-between" gap={2} flexWrap="wrap">
            <Text fontWeight="bold" textStyle="sm">
              {t(`${BATCH_KEY}.success.title`, { count })}
            </Text>
            {count > 1 && (
              <Button
                size="xs"
                variant="ghost"
                rounded="full"
                color="fg"
                aria-expanded={expanded}
                onClick={() => setExpanded((current) => !current)}
              >
                {expanded ? (
                  <LuChevronUp aria-hidden />
                ) : (
                  <LuChevronDown aria-hidden />
                )}
                {expanded
                  ? t(`${BATCH_KEY}.success.showLess`)
                  : t(`${BATCH_KEY}.success.showAll`, { count })}
              </Button>
            )}
          </HStack>
          <Link
            to={bookingsPath}
            onClick={onNavigate}
            style={{
              fontWeight: 600,
              fontSize: '0.875rem',
              textDecoration: 'underline',
              textUnderlineOffset: 3,
            }}
          >
            {borrowerName
              ? t(`${BATCH_KEY}.success.findThemOf`, { name: borrowerName })
              : t(`${BATCH_KEY}.success.findThem`)}
          </Link>
        </Stack>
      </Stack>
    </motion.div>
  )
}
