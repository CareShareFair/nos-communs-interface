import { Box, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuClock, LuTriangleAlert, LuX } from 'react-icons/lu'

import { type DeliveryStatusKey } from '@/utils/webhooks/webhookUtils'

import { PanelLabel } from './NetworkWebhookUi'

/**
 * Sender-side diagnostic: what our worker actually observed while trying to deliver —
 * distinct from the HTTP status chip, which reads the same facts from the subscriber's
 * point of view.
 */
export const NetworkWebhookDiagnosticCard = ({
  statusKey,
  httpStatus,
  reachedWire,
  lastAttemptDurationMs,
}: {
  statusKey: DeliveryStatusKey
  httpStatus: number | null
  reachedWire: boolean
  lastAttemptDurationMs: number | null | undefined
}) => {
  const { t } = useTranslation()

  const checks: Array<{ key: string; ok: boolean | null }> = [
    { key: 'signed', ok: reachedWire ? true : null },
    { key: 'reachable', ok: reachedWire ? httpStatus !== null : null },
    {
      key: 'http2xx',
      ok: reachedWire
        ? httpStatus !== null && httpStatus >= 200 && httpStatus < 300
        : null,
    },
    {
      key: 'under10s',
      ok:
        reachedWire && lastAttemptDurationMs != null
          ? lastAttemptDurationMs < 10_000
          : null,
    },
  ]

  const summary = !reachedWire
    ? t('networks.edit.webhooks.inspector.diagnostic.summary.pending')
    : statusKey === 'success'
      ? t('networks.edit.webhooks.inspector.diagnostic.summary.success')
      : httpStatus === null
        ? t('networks.edit.webhooks.inspector.diagnostic.summary.unreachable')
        : httpStatus >= 500
          ? t(
              'networks.edit.webhooks.inspector.diagnostic.summary.serverError',
              { code: httpStatus }
            )
          : t(
              'networks.edit.webhooks.inspector.diagnostic.summary.clientError',
              { code: httpStatus }
            )

  return (
    <Card.Root size="sm" borderRadius="xl">
      <Card.Body py={4}>
        <PanelLabel>
          {t('networks.edit.webhooks.inspector.diagnostic.title')}
        </PanelLabel>
        <HStack gap={2.5} mt={3} align="flex-start">
          {statusKey === 'success' ? (
            <Flex
              w={7}
              h={7}
              borderRadius="lg"
              bg="green.subtle"
              color="green.fg"
              align="center"
              justify="center"
              flexShrink={0}
            >
              <LuCheck size={14} />
            </Flex>
          ) : (
            <Flex
              w={7}
              h={7}
              borderRadius="lg"
              bg="red.subtle"
              color="red.fg"
              align="center"
              justify="center"
              flexShrink={0}
            >
              <LuTriangleAlert size={14} />
            </Flex>
          )}
          <Text fontSize="sm" color="fg.muted">
            {summary}
          </Text>
        </HStack>
        <Stack gap={1.5} mt={4}>
          {checks.map(({ key, ok }) => (
            <HStack key={key} gap={2}>
              {ok === null ? (
                <LuClock size={14} color="var(--chakra-colors-fg-subtle)" />
              ) : ok ? (
                <Box color="green.fg">
                  <LuCheck size={14} />
                </Box>
              ) : (
                <Box color="red.fg">
                  <LuX size={14} />
                </Box>
              )}
              <Text
                fontSize="sm"
                color={ok === false ? 'red.fg' : 'fg.muted'}
                fontWeight={ok === false ? 'medium' : 'normal'}
              >
                {t(`networks.edit.webhooks.inspector.diagnostic.checks.${key}`)}
              </Text>
            </HStack>
          ))}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
