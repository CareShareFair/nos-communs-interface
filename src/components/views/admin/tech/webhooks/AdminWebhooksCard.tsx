import {
  Badge,
  Button,
  Card,
  HStack,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPencil, LuPlus, LuSend, LuTrash } from 'react-icons/lu'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Skeleton } from '@/components/ui/skeleton'
import { WebhookScope } from '@/graphql/api/generated'
import {
  endpointHealth,
  formatLastDelivery,
} from '@/utils/webhooks/webhookUtils'

import { AdminWebhookFormDialog } from './AdminWebhookFormDialog'
import {
  useAdminWebhooks,
  type WebhookEndpointRow,
  type WebhookFormValues,
} from './useAdminWebhooks'

const HEALTH_COLOR: Record<string, string> = {
  disabled: 'gray',
  failing: 'red',
  idle: 'blue',
  healthy: 'green',
}

/**
 * Outgoing webhooks, as a section of the technical admin page.
 *
 * Its own folder rather than more lines in AdminTechView, which is already past the size the
 * repo aims for — and this is a self-contained feature with its own queries and dialog.
 *
 * The deliveries journal below the list is the point of the whole screen: "did Beffroi get the
 * signup" has to be answerable here rather than by reading worker logs.
 */
export const AdminWebhooksCard = () => {
  const { t, i18n } = useTranslation()
  const {
    endpoints,
    catalogueGroups,
    deliveries,
    loading,
    catalogueLoading,
    saving,
    testingId,
    save,
    remove,
    sendTest,
  } = useAdminWebhooks()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<WebhookEndpointRow | null>(null)
  const [pendingDelete, setPendingDelete] = useState<WebhookEndpointRow | null>(
    null
  )

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (endpoint: WebhookEndpointRow) => {
    setEditing(endpoint)
    setFormOpen(true)
  }

  const handleSubmit = async (values: WebhookFormValues) =>
    save(values, editing?.id)

  return (
    <Card.Root>
      <Card.Header>
        <HStack justifyContent="space-between" flexWrap="wrap" gap="3">
          <Text fontSize="lg" fontWeight="semibold">
            {t('admin:tech.webhooks.title')}
          </Text>
          <Button colorPalette="brand" size="sm" onClick={openCreate}>
            <LuPlus />
            {t('admin:tech.webhooks.add')}
          </Button>
        </HStack>
      </Card.Header>

      <Card.Body>
        <Stack gap="6">
          <Text color="fg.muted">{t('admin:tech.webhooks.description')}</Text>

          {loading ? (
            <Stack gap="2">
              <Skeleton height="10" />
              <Skeleton height="10" />
            </Stack>
          ) : endpoints.length === 0 ? (
            <Text color="fg.muted" fontStyle="italic">
              {t('admin:tech.webhooks.empty')}
            </Text>
          ) : (
            <Stack gap="4">
              {endpoints.map((endpoint) => {
                const health = endpointHealth(endpoint)

                return (
                  <Stack
                    key={endpoint.id}
                    gap="2"
                    borderWidth="1px"
                    borderRadius="md"
                    p="4"
                  >
                    <HStack
                      justifyContent="space-between"
                      flexWrap="wrap"
                      gap="2"
                    >
                      <HStack gap="2" flexWrap="wrap">
                        <Text fontWeight="medium">{endpoint.label}</Text>
                        <Badge colorPalette={HEALTH_COLOR[health]}>
                          {t(`admin:tech.webhooks.health.${health}`)}
                        </Badge>
                        {!endpoint.hasSecret && (
                          <Badge colorPalette="orange">
                            {t('admin:tech.webhooks.noSecret')}
                          </Badge>
                        )}
                        {/* Network endpoints now exist: an unattributed list is unreadable. */}
                        {endpoint.scope === WebhookScope.Network ? (
                          <Badge colorPalette="purple">
                            {t('admin:tech.webhooks.scope.network', {
                              name: endpoint.networkName,
                            })}
                          </Badge>
                        ) : (
                          <Badge colorPalette="gray">
                            {t('admin:tech.webhooks.scope.global')}
                          </Badge>
                        )}
                      </HStack>

                      <HStack gap="2">
                        <Button
                          size="xs"
                          variant="outline"
                          loading={testingId === endpoint.id}
                          onClick={() => void sendTest(endpoint.id)}
                        >
                          <LuSend />
                          {t('admin:tech.webhooks.test')}
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => openEdit(endpoint)}
                        >
                          <LuPencil />
                          {t('global:edit')}
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          colorPalette="red"
                          // Icon-only: without a name a screen reader announces "button".
                          aria-label={t('admin:tech.webhooks.deleteLabel', {
                            label: endpoint.label,
                          })}
                          onClick={() => setPendingDelete(endpoint)}
                        >
                          <LuTrash />
                        </Button>
                      </HStack>
                    </HStack>

                    <Text fontSize="sm" color="fg.muted" wordBreak="break-all">
                      {endpoint.url}
                    </Text>

                    <Text fontSize="sm" color="fg.muted">
                      {t('admin:tech.webhooks.eventCount', {
                        count: endpoint.subscribedEvents.length,
                      })}
                      {' · '}
                      {t('admin:tech.webhooks.lastDelivery', {
                        date: formatLastDelivery(
                          endpoint.lastDeliveryAt,
                          i18n.language,
                          t('admin:tech.webhooks.never')
                        ),
                      })}
                    </Text>

                    {/* The circuit breaker explains itself, so the operator never has to guess
                        why an endpoint went quiet. */}
                    {endpoint.disabledReason && (
                      <Text fontSize="sm" color="red.500">
                        {endpoint.disabledReason}
                      </Text>
                    )}
                  </Stack>
                )
              })}
            </Stack>
          )}

          {deliveries.length > 0 && (
            <Stack gap="3">
              <Text fontWeight="medium">
                {t('admin:tech.webhooks.deliveries.title')}
              </Text>
              <Table.ScrollArea maxH="80">
                <Table.Root size="sm" stickyHeader>
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader>
                        {t('admin:tech.webhooks.deliveries.event')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader>
                        {t('admin:tech.webhooks.deliveries.status')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader>
                        {t('admin:tech.webhooks.deliveries.when')}
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {deliveries.map((delivery) => (
                      <Table.Row key={delivery.id}>
                        <Table.Cell>{delivery.eventLabel}</Table.Cell>
                        {/* With two subscribers, an unattributed journal is unreadable. */}
                        <Table.Cell>
                          {delivery.endpoint?.label ?? '—'}
                        </Table.Cell>
                        <Table.Cell>
                          <HStack gap="2">
                            <Badge
                              colorPalette={
                                delivery.status === 'Success'
                                  ? 'green'
                                  : delivery.status === 'Failed'
                                    ? 'red'
                                    : 'gray'
                              }
                            >
                              {delivery.httpStatus ??
                                t(
                                  `admin:tech.webhooks.deliveries.status_${delivery.status}`,
                                  {
                                    defaultValue: delivery.status,
                                  }
                                )}
                            </Badge>
                            {delivery.error && (
                              <Text
                                fontSize="xs"
                                color="fg.muted"
                                lineClamp={1}
                              >
                                {delivery.error}
                              </Text>
                            )}
                          </HStack>
                        </Table.Cell>
                        <Table.Cell>
                          {formatLastDelivery(
                            delivery.occurredAt,
                            i18n.language,
                            '—'
                          )}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            </Stack>
          )}
        </Stack>
      </Card.Body>

      <AdminWebhookFormDialog
        open={formOpen}
        setOpen={setFormOpen}
        endpoint={editing}
        catalogueGroups={catalogueGroups}
        catalogueLoading={catalogueLoading}
        saving={saving}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        setOpen={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={t('admin:tech.webhooks.delete.title')}
        description={t('admin:tech.webhooks.delete.description', {
          label: pendingDelete?.label ?? '',
        })}
        isActive={false}
        progress={{ completed: 0, total: 0, percentage: 0 }}
        onConfirm={() => {
          if (pendingDelete) void remove(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </Card.Root>
  )
}
