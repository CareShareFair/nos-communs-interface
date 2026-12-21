import { Badge, Box, Code, Flex, HStack, Text } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuWebhook } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'
import { type JsonTokenType, tokenizeJson } from '@/utils/webhooks/jsonTokens'
import {
  type EndpointHealth,
  httpStatusTone,
} from '@/utils/webhooks/webhookUtils'

/**
 * The small presentational vocabulary every webhook screen shares, straight from the
 * design: an endpoint is an icon tile + a mono URL, a state is a dotted pill, a subscribed
 * event is a dotted mono chip. Kept here so the screens compose them instead of each
 * reinventing a slightly different table cell.
 */

/** One row of `WebhookDelivery.attemptTimeline` — a computed, non-entity API field. */
export type AttemptRow = {
  number: number
  startedAt: string
  durationMs: number | null
  httpStatus: number | null
  succeeded: boolean
  error: string | null
  responseExcerpt: string | null
  nextRetryAt: string | null
}

/** Uppercase muted label — the inspector's and the sheet's panel titles. */
export const PanelLabel = ({ children }: { children: React.ReactNode }) => (
  <Text
    fontSize="xs"
    fontWeight="bold"
    textTransform="uppercase"
    letterSpacing="wider"
    color="fg.muted"
  >
    {children}
  </Text>
)

export const WebhookTile = ({
  size = 9,
  muted = false,
}: {
  size?: number
  /** A disabled endpoint loses its color: grey tile, grey icon. */
  muted?: boolean
}) => (
  <Flex
    w={size}
    h={size}
    borderRadius="lg"
    bg={muted ? 'bg.muted' : 'blue.subtle'}
    color={muted ? 'fg.subtle' : 'blue.fg'}
    align="center"
    justify="center"
    flexShrink={0}
    transition="all 0.15s"
  >
    <LuWebhook size={size >= 10 ? 20 : 16} />
  </Flex>
)

const HEALTH_PALETTE: Record<EndpointHealth, string> = {
  disabled: 'gray',
  failing: 'red',
  idle: 'blue',
  healthy: 'green',
}

/** "Actif / En attente / En échec / Suspendu" — the dotted pill of the design's lists. */
export const WebhookHealthBadge = ({ health }: { health: EndpointHealth }) => {
  const { t } = useTranslation()

  return (
    <Badge
      colorPalette={HEALTH_PALETTE[health]}
      variant="subtle"
      borderRadius="full"
      px={2.5}
      py={0.5}
      gap={1.5}
    >
      <Box w={1.5} h={1.5} borderRadius="full" bg="currentcolor" />
      {t(`networks.edit.webhooks.health.${health}`)}
    </Badge>
  )
}

/**
 * One event, as the detail sheet lists them: dot + wire name in mono. The same chip is the
 * editor — pass `onToggle` and the whole catalogue renders with grey dots that turn green
 * when checked, instead of switching to a different form vocabulary.
 */
export const WebhookEventChip = ({
  value,
  label,
  selected = true,
  onToggle,
}: {
  value: string
  /** The catalogue's human definition, shown as a tooltip. */
  label?: string
  selected?: boolean
  onToggle?: () => void
}) => (
  <Tooltip content={label} disabled={!label} showArrow openDelay={300}>
    <HStack
      as={onToggle ? 'button' : undefined}
      onClick={onToggle}
      gap={2}
      px={2.5}
      py={1}
      borderRadius="md"
      borderWidth="1px"
      bg="bg.subtle"
      cursor={onToggle ? 'pointer' : undefined}
      transition="all 0.15s"
      _hover={
        onToggle
          ? { borderColor: 'border.emphasized', bg: 'bg.muted' }
          : undefined
      }
      aria-pressed={onToggle ? selected : undefined}
    >
      <Box
        w={1.5}
        h={1.5}
        borderRadius="full"
        bg={selected ? 'green.solid' : 'gray.emphasized'}
        flexShrink={0}
        transition="background 0.15s"
      />
      <Code
        fontSize="xs"
        bg="transparent"
        p={0}
        color={selected ? undefined : 'fg.muted'}
      >
        {value}
      </Code>
    </HStack>
  </Tooltip>
)

/** HTTP status chip: 2xx green, 4xx amber, the rest red — mono and unmissable. */
export const HttpStatusChip = ({ code }: { code: number | null }) => {
  if (code === null) {
    return (
      <Box as="span" color="fg.muted" fontSize="sm">
        —
      </Box>
    )
  }
  return (
    <Badge
      colorPalette={httpStatusTone(code)}
      variant="subtle"
      fontFamily="mono"
      px={2}
    >
      {code}
    </Badge>
  )
}

const JSON_TOKEN_COLOR: Record<JsonTokenType, string | undefined> = {
  key: 'blue.fg',
  string: 'green.fg',
  number: 'orange.fg',
  literal: 'purple.fg',
  plain: undefined,
}

/**
 * Syntax-highlighted JSON block — the inspector's payload and response panels. In-house
 * tokenizer (see jsonTokens.ts) with semantic color tokens, so it follows light/dark for
 * free and costs no dependency.
 */
export const JsonBlock = ({
  source,
  maxH,
}: {
  source: string
  maxH?: string
}) => {
  const tokens = useMemo(() => tokenizeJson(source), [source])

  return (
    <Box
      as="pre"
      fontFamily="mono"
      fontSize="xs"
      lineHeight="1.7"
      p={4}
      borderRadius="xl"
      borderWidth="1px"
      bg="bg.subtle"
      overflow="auto"
      maxH={maxH}
      w="full"
      whiteSpace="pre-wrap"
      wordBreak="break-word"
    >
      {tokens.map((token, index) => (
        <Box as="span" key={index} color={JSON_TOKEN_COLOR[token.type]}>
          {token.text}
        </Box>
      ))}
    </Box>
  )
}
