import {
  Badge,
  Box,
  Button,
  Heading,
  HStack,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuTriangleAlert, LuUsers } from 'react-icons/lu'

import { Link } from '@/routing'

import type { TodayBoard as Board, TodaySignal } from './todayApi'
import { signalHref } from './todayLinks'

const T = 'admin:today'

/** A default signal is named by the front; a watched view by its own name. */
export function signalName(
  signal: TodaySignal,
  t: (key: string) => string
): string {
  return signal.source === 'view'
    ? (signal.name ?? '')
    : t(`${T}.signals.${signal.key}`)
}

function SignalTile({ signal }: { signal: TodaySignal }) {
  const { t, i18n } = useTranslation()
  const name = signalName(signal, t)
  const count =
    signal.count === null
      ? '—'
      : new Intl.NumberFormat(i18n.language).format(signal.count)

  return (
    <Box
      asChild
      borderWidth="1px"
      borderRadius="lg"
      p="4"
      bg={signal.alert ? 'red.subtle' : 'bg'}
      borderColor={signal.alert ? 'red.muted' : 'border'}
      _hover={{
        borderColor: signal.alert ? 'red.emphasized' : 'border.emphasized',
      }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'blue.focusRing' }}
    >
      <Link
        to={signalHref(signal)}
        aria-label={t(`${T}.open`, { name })}
        data-testid={`today-signal-${signal.key}`}
      >
        <Stack gap="2">
          <HStack justify="space-between" align="flex-start" gap="2">
            <Text fontSize="sm" fontWeight="medium" color="fg.muted">
              {name}
            </Text>
            {signal.visibility === 'team' && (
              <LuUsers aria-label={t(`${T}.team`)} />
            )}
          </HStack>
          <Text
            fontSize="3xl"
            fontWeight="semibold"
            lineHeight="1"
            color={signal.alert ? 'fg.error' : 'fg'}
          >
            {count}
          </Text>
          <HStack gap="2" wrap="wrap" fontSize="xs" color="fg.muted">
            <Text>{t(`${T}.entities.${signal.entity}`)}</Text>
            {signal.threshold !== null && (
              <Text>
                · {t(`${T}.threshold`, { threshold: signal.threshold })}
              </Text>
            )}
            {signal.alert && (
              <Badge colorPalette="red" size="sm">
                {t(`${T}.alert`)}
              </Badge>
            )}
          </HStack>
          {signal.error && (
            <HStack gap="1" fontSize="xs" color="fg.warning">
              <LuTriangleAlert aria-hidden />
              <Text>{t(`${T}.invalid`)}</Text>
            </HStack>
          )}
        </Stack>
      </Link>
    </Box>
  )
}

/**
 * « Aujourd'hui »: the default signals of the server, then the views the admin watches, each a
 * tile with its count that opens its list with the spec applied. Alerts first would reorder the
 * tiles from one day to the next; the order stays the server's, alerts stand out by colour and
 * by their « À traiter » badge.
 */
export function TodayBoard({
  board,
  loading,
  failed,
  onRetry,
}: {
  board: Board | null
  loading: boolean
  failed: boolean
  onRetry: () => void
}) {
  const { t } = useTranslation()

  return (
    <Stack as="section" gap="4" aria-labelledby="admin-today-title">
      <Stack gap="1">
        <Heading as="h2" size="lg" id="admin-today-title">
          {t(`${T}.title`)}
        </Heading>
        <Text color="fg.muted" fontSize="sm">
          {t(`${T}.subtitle`)}
        </Text>
      </Stack>

      {failed && (
        <HStack gap="3" role="alert">
          <Text color="fg.error">{t(`${T}.error`)}</Text>
          <Button size="sm" variant="outline" onClick={onRetry}>
            {t(`${T}.retry`)}
          </Button>
        </HStack>
      )}

      {loading && !board && (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3, xl: 4 }} gap="4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} height="28" borderRadius="lg" />
          ))}
          <Text srOnly>{t(`${T}.loading`)}</Text>
        </SimpleGrid>
      )}

      {board && board.signals.length === 0 && (
        <Text color="fg.muted">{t(`${T}.empty`)}</Text>
      )}

      {board && board.signals.length > 0 && (
        <SimpleGrid
          as="ul"
          listStyleType="none"
          columns={{ base: 1, sm: 2, lg: 3, xl: 4 }}
          gap="4"
        >
          {board.signals.map((signal) => (
            <li key={signal.key}>
              <SignalTile signal={signal} />
            </li>
          ))}
        </SimpleGrid>
      )}

      {board && (
        <Text fontSize="xs" color="fg.muted">
          {board.omitted > 0 &&
            `${t(`${T}.omitted`, { count: board.omitted })} `}
          {t(`${T}.hint`)}
        </Text>
      )}
    </Stack>
  )
}
