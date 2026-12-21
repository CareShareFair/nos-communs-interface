import { Card, HStack, Stack, Table, Text } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo, LuPlus, LuTrash } from 'react-icons/lu'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate, useParams } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'
import {
  endpointHealth,
  formatLastDelivery,
} from '@/utils/webhooks/webhookUtils'

import { NetworkWebhookMetricsStrip } from './NetworkWebhookMetricsStrip'
import { NetworkWebhooksEmptyState } from './NetworkWebhooksEmptyState'
import { NetworkWebhooksUpsellCard } from './NetworkWebhooksUpsellCard'
import { WebhookHealthBadge, WebhookTile } from './NetworkWebhookUi'
import {
  type NetworkWebhookEndpointRow,
  useNetworkWebhooks,
} from './useNetworkWebhooks'

/**
 * "Paramètres › Webhooks" — the endpoints of one network. Plan-gated: without the Signature
 * `webhooks` feature the page shows the upsell card, exactly like the SSO page does.
 */
export const NetworkWebhooksSettingsView = () => {
  const { t, i18n } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()

  if (!slug) {
    throw new Error('slug is required')
  }

  const {
    network,
    networkLoading,
    networkError,
    hasFeature,
    endpoints,
    endpointsLoading,
    metrics,
    setEnabled,
    remove,
  } = useNetworkWebhooks(slug)

  const [pendingDelete, setPendingDelete] =
    useState<NetworkWebhookEndpointRow | null>(null)

  if (networkError) return t('global:error')
  if (networkLoading || !network) return <FullScreenLoader />

  const detailPath = (endpoint: NetworkWebhookEndpointRow) =>
    generatePath(NetworksRoutes.SettingsWebhookDetail, {
      slug,
      endpointId: extractIdFromIri(endpoint.id),
    })

  const columnHeader = (label: string) => (
    <Table.ColumnHeader
      py={3}
      px={5}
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
    <HubPage
      title={t('networks.edit.webhooks.title')}
      description={t('networks.edit.webhooks.subTitle')}
      actions={
        hasFeature && endpoints.length > 0 ? (
          <Button asChild colorPalette="brand" size="sm" borderRadius="full">
            <Link
              to={generatePath(NetworksRoutes.SettingsWebhookNew, { slug })}
            >
              <LuPlus />
              {t('networks.edit.webhooks.actions.create')}
            </Link>
          </Button>
        ) : undefined
      }
    >
      {!hasFeature ? (
        <NetworkWebhooksUpsellCard />
      ) : endpointsLoading ? (
        <Stack gap="2">
          <Skeleton height="10" />
          <Skeleton height="10" />
        </Stack>
      ) : endpoints.length === 0 ? (
        <NetworkWebhooksEmptyState slug={slug} />
      ) : (
        <Stack gap={5}>
          {metrics && <NetworkWebhookMetricsStrip metrics={metrics} />}

          <Card.Root borderRadius="xl" overflow="hidden">
            <Card.Body p={0}>
              <Table.Root size="md">
                <Table.Header>
                  <Table.Row>
                    {columnHeader(t('networks.edit.webhooks.table.endpoint'))}
                    {columnHeader(t('networks.edit.webhooks.table.events'))}
                    {columnHeader(t('networks.edit.webhooks.table.status'))}
                    {columnHeader(
                      t('networks.edit.webhooks.table.lastDelivery')
                    )}
                    <Table.ColumnHeader bg="bg.subtle" />
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {endpoints.map((endpoint) => {
                    const health = endpointHealth(endpoint)
                    const events = Array.isArray(endpoint.subscribedEvents)
                      ? (endpoint.subscribedEvents as string[])
                      : []

                    return (
                      <Table.Row
                        key={endpoint.id}
                        cursor="pointer"
                        _hover={{ bg: 'bg.muted' }}
                        onClick={() => navigate(detailPath(endpoint))}
                      >
                        <Table.Cell py={4} px={5}>
                          <HStack gap={3}>
                            <WebhookTile muted={!endpoint.enabled} />
                            <Stack gap={0.5} minW={0}>
                              <Text
                                fontFamily="mono"
                                fontSize="sm"
                                fontWeight="medium"
                                truncate
                                maxW={{ base: '3xs', lg: 'sm' }}
                              >
                                {endpoint.url}
                              </Text>
                              <Text fontSize="xs" color="fg.muted" truncate>
                                {endpoint.label}
                              </Text>
                            </Stack>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell py={4} px={5}>
                          <Text fontSize="sm" color="fg.muted">
                            {t('networks.edit.webhooks.table.eventsCount', {
                              count: events.length,
                            })}
                          </Text>
                        </Table.Cell>
                        <Table.Cell py={4} px={5}>
                          <WebhookHealthBadge health={health} />
                        </Table.Cell>
                        <Table.Cell py={4} px={5}>
                          <Text fontSize="sm" color="fg.muted">
                            {formatLastDelivery(
                              endpoint.lastDeliveryAt,
                              i18n.language,
                              t('networks.edit.webhooks.table.never')
                            )}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          py={4}
                          px={5}
                          textAlign="end"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <HStack justify="flex-end" gap={1}>
                            <Switch
                              size="sm"
                              mr={2}
                              checked={endpoint.enabled}
                              onCheckedChange={({ checked }) =>
                                void setEnabled(endpoint.id, checked)
                              }
                              aria-label={t(
                                'networks.edit.webhooks.actions.toggle'
                              )}
                            />
                            <Button
                              size="xs"
                              variant="ghost"
                              colorPalette="red"
                              onClick={() => setPendingDelete(endpoint)}
                              aria-label={t(
                                'networks.edit.webhooks.actions.delete'
                              )}
                            >
                              <LuTrash />
                            </Button>
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                    )
                  })}
                </Table.Body>
              </Table.Root>
            </Card.Body>
          </Card.Root>

          <HStack
            gap={2.5}
            px={4}
            py={3}
            borderRadius="lg"
            bg="brand.subtle"
            color="brand.fg"
            align="flex-start"
          >
            <LuInfo size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <Text fontSize="sm">
              {t('networks.edit.webhooks.inheritanceNote')}
            </Text>
          </HStack>
        </Stack>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        setOpen={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={t('networks.edit.webhooks.delete.title')}
        description={t('networks.edit.webhooks.delete.description', {
          label: pendingDelete?.label ?? '',
        })}
        isActive={false}
        progress={{ completed: 0, total: 0, percentage: 0 }}
        onConfirm={() => {
          if (pendingDelete) void remove(pendingDelete.id)
          setPendingDelete(null)
        }}
      />
    </HubPage>
  )
}
