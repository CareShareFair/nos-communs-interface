import {
  Badge,
  Box,
  Card,
  Code,
  HStack,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuRefreshCw } from 'react-icons/lu'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { Button } from '@/components/ui/button'
import { ClipboardButton, ClipboardRoot } from '@/components/ui/clipboard'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'
import { looksLikeJson } from '@/utils/webhooks/jsonTokens'
import {
  deliveryStatusKey,
  formatDuration,
} from '@/utils/webhooks/webhookUtils'

import { NetworkWebhookAttemptTimeline } from './NetworkWebhookAttemptTimeline'
import { NetworkWebhookDiagnosticCard } from './NetworkWebhookDiagnosticCard'
import {
  type AttemptRow,
  HttpStatusChip,
  JsonBlock,
  PanelLabel,
} from './NetworkWebhookUi'
import { useNetworkWebhookDelivery } from './useNetworkWebhookDelivery'

/**
 * The delivery inspector: exactly what was sent (the projected payload), what came back
 * (status, response excerpt), the attempt stepper with the planned retries, and a
 * sender-side diagnostic of the failure.
 */
export const NetworkWebhookDeliveryView = () => {
  const { t, i18n } = useTranslation()
  const { slug, endpointId, deliveryId } = useParams<{
    slug: string
    endpointId: string
    deliveryId: string
  }>()

  if (!slug || !endpointId || !deliveryId) {
    throw new Error('slug, endpointId and deliveryId are required')
  }

  const { delivery, loading, error, replaying, replay } =
    useNetworkWebhookDelivery(slug, deliveryId)

  if (error) return t('global:error')
  if (loading && !delivery) return <FullScreenLoader />
  if (!delivery) return t('global:error')

  const statusKey = deliveryStatusKey(delivery.status) ?? 'pending'
  const attempts: AttemptRow[] = Array.isArray(delivery.attemptTimeline)
    ? (delivery.attemptTimeline as AttemptRow[])
    : []
  const payloadJson = JSON.stringify(delivery.payload ?? {}, null, 2)
  const payloadBytes = new TextEncoder().encode(payloadJson).length
  const lastAttempt = attempts[attempts.length - 1]
  const nextRetryAt =
    statusKey === 'failed' ? (lastAttempt?.nextRetryAt ?? null) : null

  // Pending slots up to the endpoint's budget — only while retries are still planned.
  const maxAttempts = delivery.endpoint.maxAttempts ?? attempts.length
  const pendingSlots =
    statusKey !== 'success' && nextRetryAt !== null
      ? Math.max(0, maxAttempts - attempts.length)
      : 0

  const time = (value: string) =>
    new Date(value).toLocaleTimeString(i18n.language)

  const facts: Array<[string, React.ReactNode]> = [
    [
      'event',
      <Text
        key="v"
        fontFamily="mono"
        fontSize="sm"
        fontWeight="semibold"
        truncate
      >
        {delivery.eventValue}
      </Text>,
    ],
    [
      'endpoint',
      <Text key="v" fontSize="sm" fontWeight="semibold" truncate>
        {delivery.endpoint.label}
      </Text>,
    ],
    [
      'occurredAt',
      <Text key="v" fontSize="sm" fontWeight="semibold">
        {new Date(delivery.occurredAt).toLocaleString(i18n.language, {
          dateStyle: 'medium',
          timeStyle: 'short',
        })}
      </Text>,
    ],
    [
      'duration',
      <Text key="v" fontSize="sm" fontWeight="semibold">
        {formatDuration(lastAttempt?.durationMs ?? null, i18n.language)}
      </Text>,
    ],
    [
      'attempts',
      <Text key="v" fontSize="sm" fontWeight="semibold">
        {t('networks.edit.webhooks.inspector.attemptShort', {
          count: delivery.attempts,
          max: maxAttempts,
        })}
      </Text>,
    ],
    [
      'next',
      <Text key="v" fontSize="sm" fontWeight="semibold">
        {nextRetryAt
          ? t('networks.edit.webhooks.inspector.around', {
              time: time(nextRetryAt),
            })
          : '—'}
      </Text>,
    ],
  ]

  // Sender-side diagnostic: what our worker actually observed.
  const httpStatus = lastAttempt?.httpStatus ?? null
  const reachedWire = attempts.length > 0

  const detailPath = generatePath(NetworksRoutes.SettingsWebhookDetail, {
    slug,
    endpointId,
  })

  return (
    <HubPage
      title={delivery.eventId}
      description={t('networks.edit.webhooks.inspector.subTitle')}
      crumbs={[
        { label: delivery.endpoint.label, to: detailPath },
        { label: delivery.eventValue },
      ]}
      backTo={{
        label: t('networks.edit.webhooks.back.detail'),
        to: detailPath,
      }}
      actions={
        <HStack gap={2}>
          <HttpStatusChip code={httpStatus} />
          <Badge
            colorPalette={
              statusKey === 'failed'
                ? 'red'
                : statusKey === 'success'
                  ? 'green'
                  : 'blue'
            }
            variant="subtle"
            borderRadius="full"
            px={2.5}
            gap={1.5}
          >
            <Box w={1.5} h={1.5} borderRadius="full" bg="currentcolor" />
            {t(`networks.edit.webhooks.log.status.${statusKey}`)}
          </Badge>
          <ClipboardRoot value={payloadJson}>
            <ClipboardButton
              size="sm"
              variant="outline"
              borderRadius="full"
              label={t('networks.edit.webhooks.inspector.copyJson')}
            />
          </ClipboardRoot>
          <Button
            size="sm"
            colorPalette="brand"
            borderRadius="full"
            loading={replaying}
            onClick={() => void replay()}
          >
            <LuRefreshCw />
            {t('networks.edit.webhooks.log.replay')}
          </Button>
        </HStack>
      }
    >
      <Card.Root size="sm" borderRadius="xl">
        <Card.Body py={4}>
          <SimpleGrid
            columns={{ base: 2, md: 3, lg: 6 }}
            gap={{ base: 4, lg: 0 }}
          >
            {facts.map(([key, value], index) => (
              <Box
                key={key}
                minW={0}
                pl={{ base: 0, lg: index > 0 ? 4 : 0 }}
                borderLeftWidth={{ base: 0, lg: index > 0 ? '1px' : 0 }}
              >
                <PanelLabel>
                  {t(`networks.edit.webhooks.inspector.facts.${key}`)}
                </PanelLabel>
                <Box mt={1}>{value}</Box>
              </Box>
            ))}
          </SimpleGrid>
        </Card.Body>
      </Card.Root>

      {/* Delivered first try: a one-step timeline says nothing — the facts strip already
          carries the duration. The card only earns its place with retries. */}
      {!(statusKey === 'success' && attempts.length <= 1) && (
        <NetworkWebhookAttemptTimeline
          attempts={attempts}
          pendingSlots={pendingSlots}
          nextRetryAt={nextRetryAt}
          locale={i18n.language}
        />
      )}

      <SimpleGrid columns={{ base: 1, lg: 5 }} gap={6} alignItems="start">
        <Box gridColumn={{ lg: 'span 3' }}>
          <HStack justify="space-between" mb={2}>
            <PanelLabel>
              {t('networks.edit.webhooks.inspector.payload')} · POST
            </PanelLabel>
            <Text fontSize="xs" fontFamily="mono" color="fg.subtle">
              {t('networks.edit.webhooks.inspector.payloadMeta', {
                size: payloadBytes,
              })}
            </Text>
          </HStack>
          <JsonBlock source={payloadJson} maxH="lg" />
        </Box>

        <Stack gap={6} gridColumn={{ lg: 'span 2' }}>
          <Box>
            <HStack justify="space-between" mb={2}>
              <PanelLabel>
                {t('networks.edit.webhooks.inspector.response')}
                {httpStatus !== null && ` · ${httpStatus}`}
              </PanelLabel>
            </HStack>
            {lastAttempt?.responseExcerpt ? (
              looksLikeJson(lastAttempt.responseExcerpt) ? (
                <JsonBlock source={lastAttempt.responseExcerpt} />
              ) : (
                <Code
                  display="block"
                  whiteSpace="pre-wrap"
                  p={4}
                  fontSize="xs"
                  lineHeight="1.6"
                  borderRadius="xl"
                  borderWidth="1px"
                  w="full"
                >
                  {lastAttempt.responseExcerpt}
                </Code>
              )
            ) : (
              <Text color="fg.muted" fontStyle="italic" fontSize="sm">
                {t('networks.edit.webhooks.inspector.noResponse')}
              </Text>
            )}
          </Box>

          <NetworkWebhookDiagnosticCard
            statusKey={statusKey}
            httpStatus={httpStatus}
            reachedWire={reachedWire}
            lastAttemptDurationMs={lastAttempt?.durationMs}
          />
        </Stack>
      </SimpleGrid>
    </HubPage>
  )
}
