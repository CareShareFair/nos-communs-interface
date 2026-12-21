import { useMutation } from '@apollo/client/react'
import {
  Alert,
  Box,
  Card,
  Editable,
  HStack,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrash } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { SplitButton } from '@/components/atoms/Button/SplitButton'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  DeleteNetworkWebhookEndpointDocument,
  UpdateNetworkWebhookEndpointDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate, useParams } from '@/routing'
import {
  formatDuration,
  formatLastDelivery,
  formatSuccessRate,
  isValidWebhookUrl,
  MAX_ATTEMPTS_CHOICES,
  normalizeWebhookUrl,
} from '@/utils/webhooks/webhookUtils'

import { NetworkWebhookEventsCard } from './NetworkWebhookEventsCard'
import { NetworkWebhookHeadersCard } from './NetworkWebhookHeadersCard'
import { NetworkWebhookLogCard } from './NetworkWebhookLogCard'
import { NetworkWebhookSecretCard } from './NetworkWebhookSecretCard'
import { NetworkWebhookSecretRevealDialog } from './NetworkWebhookSecretRevealDialog'
import { NetworkWebhookTesterDialog } from './NetworkWebhookTesterDialog'
import { WebhookTile } from './NetworkWebhookUi'
import { useNetworkWebhookCatalogue } from './useNetworkWebhookCatalogue'
import { useNetworkWebhookEndpoint } from './useNetworkWebhookEndpoint'

/**
 * Hover-revealed inline editor. Chakra's Editable in controlled mode needs the keystrokes
 * reflected back through onValueChange — without it the input stays frozen on the initial
 * value and every commit is a no-op. Local draft state does that, resynced when the server
 * value changes (refetch after a save).
 */
const InlineEditable = ({
  value,
  onCommit,
  ...rootProps
}: {
  value: string
  /** Returns whether the commit was accepted — on false, the draft snaps back. */
  onCommit: (value: string) => boolean | Promise<boolean>
} & Omit<
  React.ComponentProps<typeof Editable.Root>,
  'value' | 'onValueChange' | 'onValueCommit'
>) => {
  const [draft, setDraft] = useState(value)

  useEffect(() => setDraft(value), [value])

  return (
    <Editable.Root
      value={draft}
      onValueChange={({ value: next }) => setDraft(next)}
      onValueCommit={({ value: next }) => {
        void (async () => {
          if (!(await onCommit(next))) setDraft(value)
        })()
      }}
      onValueRevert={() => setDraft(value)}
      activationMode="click"
      submitMode="both"
      {...rootProps}
    >
      <Editable.Preview
        w="full"
        maxW="full"
        py={0.5}
        borderRadius="md"
        truncate
        display="block"
        _hover={{ bg: 'bg.muted' }}
      />
      <Editable.Input py={0.5} />
    </Editable.Root>
  )
}

/**
 * The endpoint sheet — and its editor: no dedicated edit page. The name and URL are
 * editable in place (hover reveals the field, click focuses it, Enter or blur commits),
 * the subscribed events open into the catalogue inside their own card, and the
 * reliability knobs apply on change.
 */
export const NetworkWebhookDetailView = () => {
  const { t, i18n } = useTranslation()
  const { slug, endpointId } = useParams<{
    slug: string
    endpointId: string
  }>()
  const navigate = useNavigate()

  if (!slug || !endpointId) {
    throw new Error('slug and endpointId are required')
  }

  const {
    endpoint,
    loading,
    error,
    metrics,
    testing,
    rotating,
    revealedSecret,
    dismissRevealedSecret,
    sendTest,
    rotateSecret,
    refetch,
  } = useNetworkWebhookEndpoint(slug, endpointId)
  const { catalogue } = useNetworkWebhookCatalogue(slug)

  const [updateEndpoint] = useMutation(UpdateNetworkWebhookEndpointDocument)
  const [deleteEndpoint] = useMutation(DeleteNetworkWebhookEndpointDocument)
  const [testerOpen, setTesterOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (error) return t('global:error')
  if (loading || !endpoint) return <FullScreenLoader />

  const events = Array.isArray(endpoint.subscribedEvents)
    ? (endpoint.subscribedEvents as string[])
    : []

  const patch = async (
    input: Record<string, unknown>,
    successKey = 'toasts:network.webhook.save.success'
  ): Promise<boolean> => {
    try {
      await updateEndpoint({
        variables: { input: { id: endpoint.id, ...input } },
      })
      refetch()
      toast.success(t(successKey))
      return true
    } catch (caught) {
      toast.error(
        caught instanceof Error && caught.message
          ? caught.message
          : t('toasts:network.webhook.save.error')
      )
      return false
    }
  }

  const commitLabel = (value: string) => {
    const label = value.trim()
    if (label === endpoint.label) return true
    if (label === '') {
      toast.error(t('networks.edit.webhooks.form.label.invalid'))
      return false
    }
    return patch({ label })
  }

  const commitUrl = (value: string) => {
    const url = normalizeWebhookUrl(value)
    if (url === endpoint.url) return true
    if (!isValidWebhookUrl(url)) {
      toast.error(t('networks.edit.webhooks.form.url.invalid'))
      return false
    }
    return patch({ url })
  }

  const handleDelete = async () => {
    try {
      await deleteEndpoint({ variables: { input: { id: endpoint.id } } })
      toast.success(t('toasts:network.webhook.delete.success'))
      setDeleteOpen(false)
      // Close first, navigate a beat later — navigating from an open dialog cancels the nav.
      setTimeout(
        () => navigate(generatePath(NetworksRoutes.SettingsWebhooks, { slug })),
        150
      )
    } catch {
      toast.error(t('toasts:network.webhook.delete.error'))
    }
  }

  const stats = [
    {
      key: 'deliveries',
      value: metrics ? metrics.deliveries.toLocaleString(i18n.language) : '—',
    },
    {
      key: 'successRate',
      value: formatSuccessRate(metrics?.successRate ?? null, i18n.language),
    },
    {
      key: 'avgLatency',
      value: formatDuration(metrics?.avgLatencyMs ?? null, i18n.language),
    },
    {
      key: 'lastFailure',
      value: formatLastDelivery(
        metrics?.lastFailureAt,
        i18n.language,
        t('networks.edit.webhooks.table.never')
      ),
    },
  ] as const

  return (
    <HubPage
      title={endpoint.label}
      hideHeading
      crumbs={[{ label: endpoint.label }]}
      backTo={{
        label: t('networks.edit.webhooks.back.list'),
        to: generatePath(NetworksRoutes.SettingsWebhooks, { slug }),
      }}
    >
      {endpoint.disabledReason && (
        <Alert.Root status="error" borderRadius="lg">
          <Alert.Indicator />
          <Alert.Description fontSize="sm">
            {endpoint.disabledReason}
          </Alert.Description>
        </Alert.Root>
      )}

      <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6} alignItems="start">
        <Stack gap={6} gridColumn={{ lg: 'span 2' }}>
          <Card.Root borderRadius="xl">
            <Card.Body>
              <Stack gap={0}>
                <HStack gap={3} align="flex-start">
                  <WebhookTile size={10} muted={!endpoint.enabled} />
                  <Stack gap={0} flex={1} minW={0}>
                    {/* Name and URL edit in place: hover reveals the field, Enter/blur commits. */}
                    <InlineEditable
                      value={endpoint.label}
                      onCommit={commitLabel}
                      fontSize="xl"
                      fontWeight="bold"
                    />
                    <InlineEditable
                      value={endpoint.url}
                      onCommit={commitUrl}
                      fontFamily="mono"
                      fontSize="sm"
                      color="fg.muted"
                    />
                  </Stack>
                  <HStack gap={3} flexShrink={0} pt={1}>
                    {endpoint.createdAtIso && (
                      <Text
                        fontSize="xs"
                        color="fg.subtle"
                        display={{ base: 'none', md: 'block' }}
                      >
                        {t('networks.edit.webhooks.detail.createdAt', {
                          date: new Date(
                            endpoint.createdAtIso
                          ).toLocaleDateString(i18n.language, {
                            dateStyle: 'long',
                          }),
                        })}
                      </Text>
                    )}
                    {/* Split button: the primary action follows the status, the menu
                        carries the occasional ones (test, delete). */}
                    <SplitButton
                      variant="outline"
                      size="xs"
                      buttonLabel={
                        endpoint.enabled
                          ? t('networks.edit.webhooks.detail.deactivate')
                          : t('networks.edit.webhooks.detail.activate')
                      }
                      onPrimaryClick={() =>
                        void patch(
                          { enabled: !endpoint.enabled },
                          endpoint.enabled
                            ? 'toasts:network.webhook.suspend.success'
                            : 'toasts:network.webhook.resume.success'
                        )
                      }
                      menuItems={[
                        {
                          value: 'delete',
                          label: t('networks.edit.webhooks.actions.delete'),
                          icon: <LuTrash />,
                          destructive: true,
                          onClick: () => setDeleteOpen(true),
                        },
                      ]}
                    />
                  </HStack>
                </HStack>

                <SimpleGrid
                  columns={{ base: 2, md: 4 }}
                  mt={5}
                  pt={5}
                  borderTopWidth="1px"
                >
                  {stats.map((stat, index) => (
                    <Box
                      key={stat.key}
                      pl={{ base: 0, md: index > 0 ? 5 : 0 }}
                      borderLeftWidth={{ base: 0, md: index > 0 ? '1px' : 0 }}
                    >
                      <Text
                        fontSize="xs"
                        fontWeight="bold"
                        textTransform="uppercase"
                        letterSpacing="wider"
                        color="fg.muted"
                      >
                        {t(`networks.edit.webhooks.metrics.${stat.key}`)}
                      </Text>
                      <Text fontSize="xl" fontWeight="bold" mt={1}>
                        {stat.value}
                      </Text>
                    </Box>
                  ))}
                </SimpleGrid>
              </Stack>
            </Card.Body>
          </Card.Root>

          {/* The journal lives on the sheet: no dedicated page. */}
          <NetworkWebhookLogCard
            slug={slug}
            endpointId={endpointId}
            onSendTest={() => setTesterOpen(true)}
          />
        </Stack>

        <Stack gap={6}>
          <NetworkWebhookSecretCard
            hasSecret={endpoint.hasSecret}
            rotating={rotating}
            onRotate={() => void rotateSecret()}
          />
          <NetworkWebhookEventsCard
            slug={slug}
            endpointId={endpoint.id}
            subscribedEvents={events}
            onSaved={refetch}
          />
          <Card.Root borderRadius="xl">
            <Card.Header pb={3}>
              <Text fontWeight="semibold">
                {t('networks.edit.webhooks.form.reliability')}
              </Text>
            </Card.Header>
            <Card.Body pt={0}>
              <Stack gap={4}>
                <NativeSelect.Root size="sm">
                  <NativeSelect.Field
                    value={String(endpoint.maxAttempts)}
                    borderRadius="lg"
                    onChange={(event) =>
                      void patch({ maxAttempts: Number(event.target.value) })
                    }
                  >
                    {MAX_ATTEMPTS_CHOICES.map((choice) => (
                      <option key={choice} value={choice}>
                        {t('networks.edit.webhooks.form.maxAttempts.option', {
                          count: choice,
                        })}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
                <Switch
                  size="sm"
                  checked={endpoint.autoDisableOnFailure}
                  onCheckedChange={({ checked }) =>
                    void patch({ autoDisableOnFailure: checked })
                  }
                >
                  <Text fontSize="sm">
                    {t('networks.edit.webhooks.form.autoDisable.label')}
                  </Text>
                </Switch>
              </Stack>
            </Card.Body>
          </Card.Root>
          <NetworkWebhookHeadersCard networkId={endpoint.networkId ?? null} />
        </Stack>
      </SimpleGrid>

      <NetworkWebhookTesterDialog
        open={testerOpen}
        setOpen={setTesterOpen}
        endpointUrl={endpoint.url}
        catalogue={catalogue}
        testing={testing}
        onSend={sendTest}
      />
      <NetworkWebhookSecretRevealDialog
        secret={revealedSecret}
        onDismiss={dismissRevealedSecret}
      />
      <ConfirmDialog
        open={deleteOpen}
        setOpen={setDeleteOpen}
        title={t('networks.edit.webhooks.delete.title')}
        description={t('networks.edit.webhooks.delete.description', {
          label: endpoint.label,
        })}
        isActive={false}
        progress={{ completed: 0, total: 0, percentage: 0 }}
        onConfirm={() => void handleDelete()}
      />
    </HubPage>
  )
}
