import {
  Box,
  Card,
  HStack,
  Input,
  NativeSelect,
  SegmentGroup,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuDownload,
  LuEllipsisVertical,
  LuRefreshCw,
  LuSend,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/menu'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import {
  type DeliveryStatusKey,
  deliveryStatusKey,
} from '@/utils/webhooks/webhookUtils'

import { downloadDeliveriesCsv } from './networkWebhookApi'
import { HttpStatusChip } from './NetworkWebhookUi'
import { useNetworkWebhookCatalogue } from './useNetworkWebhookCatalogue'
import { WEBHOOK_ENDPOINT_IRI_PREFIX } from './useNetworkWebhookEndpoint'
import {
  type DeliveryStatusFilter,
  useNetworkWebhookLog,
} from './useNetworkWebhookLog'

const STATUS_DOT: Record<DeliveryStatusKey, string> = {
  pending: 'blue.solid',
  success: 'green.solid',
  failed: 'red.solid',
}

/** Debounces free-text input before it drives a GraphQL request per filter change. */
const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}

/**
 * The endpoint's journal as an embeddable card — it lives on the sheet itself, no
 * dedicated page: filters, rows (click opens the delivery inspector), replay, CSV
 * export and the shared cursor pager.
 */
export const NetworkWebhookLogCard = ({
  slug,
  endpointId,
  onSendTest,
}: {
  slug: string
  endpointId: string
  /** Opens the sheet's tester dialog — the journal is where its outcome lands. */
  onSendTest?: () => void
}) => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { token } = useAuth()

  const {
    deliveries,
    totalCount,
    pageInfo,
    pageSize,
    setPageSize,
    setAfterCursor,
    setBeforeCursor,
    loading,
    error,
    status,
    setStatus,
    eventType,
    setEventType,
    eventId,
    setEventId,
    replayingId,
    replay,
    refetch,
  } = useNetworkWebhookLog(slug, endpointId)
  const { catalogue } = useNetworkWebhookCatalogue(slug)
  const [exporting, setExporting] = useState(false)

  // Typed immediately for feedback, debounced before it drives a GraphQL request.
  const [eventIdInput, setEventIdInput] = useState(eventId)
  const debouncedEventId = useDebouncedValue(eventIdInput, 300)
  useEffect(() => {
    if (debouncedEventId !== eventId) setEventId(debouncedEventId)
  }, [debouncedEventId])

  if (error) return <Text color="fg.muted">{t('global:error')}</Text>

  const statusItems: Array<{ value: DeliveryStatusFilter; label: string }> = [
    { value: 'all', label: t('networks.edit.webhooks.log.filters.all') },
    {
      value: 'success',
      label: t('networks.edit.webhooks.log.filters.success'),
    },
    { value: 'failed', label: t('networks.edit.webhooks.log.filters.failed') },
  ]

  const handleExport = async () => {
    setExporting(true)
    try {
      await downloadDeliveriesCsv(
        slug,
        `${WEBHOOK_ENDPOINT_IRI_PREFIX}${endpointId}`,
        { token: token ?? undefined, language: i18n.language }
      )
    } catch {
      toast.error(t('toasts:network.webhook.export.error'))
    } finally {
      setExporting(false)
    }
  }

  const columnHeader = (label: string) => (
    <Table.ColumnHeader
      py={2.5}
      px={4}
      fontSize="xs"
      fontWeight="bold"
      textTransform="uppercase"
      letterSpacing="wider"
      color="fg.muted"
      bg="bg.subtle"
    >
      {label}
    </Table.ColumnHeader>
  )

  return (
    <Card.Root borderRadius="xl" overflow="hidden">
      <Card.Header borderBottomWidth="1px" py={3}>
        {/* One flex line: title — filters — kebab. Wraps on narrow screens. */}
        <HStack gap={3} flexWrap="wrap" w="full">
          <Text fontWeight="semibold" flexShrink={0}>
            {t('networks.edit.webhooks.log.title')}
          </Text>
          <HStack gap={2} flexWrap="wrap" flex={1} justify="flex-end">
            <Input
              size="sm"
              maxW="40"
              borderRadius="full"
              placeholder={t('networks.edit.webhooks.log.filters.eventId')}
              value={eventIdInput}
              onChange={(event) => setEventIdInput(event.target.value)}
            />
            <NativeSelect.Root size="sm" maxW="44">
              <NativeSelect.Field
                value={eventType}
                borderRadius="full"
                onChange={(event) => setEventType(event.target.value)}
              >
                <option value="">
                  {t('networks.edit.webhooks.log.filters.allEvents')}
                </option>
                {catalogue.map((entry) => (
                  <option key={entry.value} value={entry.value}>
                    {entry.value}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
            <SegmentGroup.Root
              size="sm"
              borderRadius="full"
              value={status}
              onValueChange={({ value }) =>
                setStatus((value ?? 'all') as DeliveryStatusFilter)
              }
            >
              <SegmentGroup.Indicator borderRadius="full" />
              <SegmentGroup.Items
                items={statusItems.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
              />
            </SegmentGroup.Root>
          </HStack>
          <MenuRoot positioning={{ placement: 'bottom-end' }}>
            <MenuTrigger asChild>
              <Button
                size="xs"
                variant="ghost"
                borderRadius="full"
                aria-label={t('networks.edit.webhooks.log.title')}
              >
                <LuEllipsisVertical />
              </Button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem value="refresh" onClick={refetch}>
                <LuRefreshCw />
                {t('networks.edit.webhooks.log.refresh')}
              </MenuItem>
              <MenuItem
                value="export"
                disabled={exporting}
                onClick={() => void handleExport()}
              >
                <LuDownload />
                {t('networks.edit.webhooks.log.export')}
              </MenuItem>
              {onSendTest && (
                <>
                  <MenuSeparator />
                  <MenuItem value="test" onClick={onSendTest}>
                    <LuSend />
                    {t('networks.edit.webhooks.actions.test')}
                  </MenuItem>
                </>
              )}
            </MenuContent>
          </MenuRoot>
        </HStack>
      </Card.Header>
      <Card.Body p={0}>
        {loading ? (
          <Stack gap="2" p={4}>
            <Skeleton height="8" />
            <Skeleton height="8" />
            <Skeleton height="8" />
          </Stack>
        ) : deliveries.length === 0 ? (
          <Text color="fg.muted" fontStyle="italic" p={4}>
            {t('networks.edit.webhooks.log.empty')}
          </Text>
        ) : (
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                {columnHeader(t('networks.edit.webhooks.log.table.event'))}
                {columnHeader(t('networks.edit.webhooks.log.table.code'))}
                {columnHeader(t('networks.edit.webhooks.log.table.occurredAt'))}
                {columnHeader(t('networks.edit.webhooks.log.table.attempts'))}
                <Table.ColumnHeader bg="bg.subtle" />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {deliveries.map((delivery) => {
                const statusKey = deliveryStatusKey(delivery.status)

                return (
                  <Table.Row
                    key={delivery.id}
                    cursor="pointer"
                    _hover={{ bg: 'bg.muted' }}
                    onClick={() =>
                      navigate(
                        generatePath(NetworksRoutes.SettingsWebhookDelivery, {
                          slug,
                          endpointId,
                          deliveryId: delivery.id.split('/').pop() ?? '',
                        })
                      )
                    }
                  >
                    <Table.Cell py={3} px={4}>
                      <HStack gap={2.5}>
                        <Box
                          w={1.5}
                          h={1.5}
                          borderRadius="full"
                          bg={statusKey ? STATUS_DOT[statusKey] : 'gray.solid'}
                          flexShrink={0}
                        />
                        <Stack gap={0} minW={0}>
                          <Text
                            fontFamily="mono"
                            fontSize="sm"
                            fontWeight="medium"
                          >
                            {delivery.eventValue}
                          </Text>
                          <Text
                            fontSize="xs"
                            color="fg.muted"
                            fontFamily="mono"
                            truncate
                            maxW="3xs"
                          >
                            {delivery.eventId}
                          </Text>
                        </Stack>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell py={3} px={4}>
                      <HttpStatusChip code={delivery.httpStatus ?? null} />
                    </Table.Cell>
                    <Table.Cell py={3} px={4}>
                      <Text fontSize="sm" color="fg.muted">
                        {new Date(delivery.occurredAt).toLocaleString(
                          i18n.language,
                          { dateStyle: 'short', timeStyle: 'short' }
                        )}
                      </Text>
                    </Table.Cell>
                    <Table.Cell py={3} px={4}>
                      <Text
                        fontSize="sm"
                        color={statusKey === 'failed' ? 'red.fg' : 'fg.muted'}
                        fontWeight={
                          statusKey === 'failed' ? 'semibold' : 'normal'
                        }
                      >
                        {delivery.attempts}
                      </Text>
                    </Table.Cell>
                    <Table.Cell
                      py={3}
                      px={4}
                      textAlign="end"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {statusKey === 'failed' && (
                        <Button
                          size="2xs"
                          colorPalette="brand"
                          borderRadius="full"
                          loading={replayingId === delivery.id}
                          onClick={() => void replay(delivery.id)}
                        >
                          <LuRefreshCw />
                          {t('networks.edit.webhooks.log.replay')}
                        </Button>
                      )}
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Root>
        )}
      </Card.Body>
      <Card.Footer
        justifyContent="space-between"
        flexWrap="wrap"
        gap={3}
        borderTopWidth="1px"
        py={3}
      >
        <Text fontSize="sm" color="fg.muted">
          {t('networks.edit.webhooks.log.total', { count: totalCount })}
        </Text>
        <Pagination
          pageInfo={pageInfo}
          loading={loading}
          compact
          setBeforeCursor={(cursor) => {
            setBeforeCursor(cursor ?? undefined)
            if (cursor != null) setAfterCursor(undefined)
          }}
          setAfterCursor={(cursor) => {
            setAfterCursor(cursor ?? undefined)
            if (cursor != null) setBeforeCursor(undefined)
          }}
          currentPageSize={pageSize}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[10, 20, 50]}
        />
      </Card.Footer>
    </Card.Root>
  )
}
