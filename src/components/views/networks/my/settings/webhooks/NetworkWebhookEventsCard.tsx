import { useMutation } from '@apollo/client/react'
import { Card, HStack, Stack, Text, Wrap } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuPencil } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UpdateNetworkWebhookEndpointDocument } from '@/graphql/api/generated'
import { toggleEvent } from '@/utils/webhooks/webhookUtils'

import { WebhookEventChip } from './NetworkWebhookUi'
import { useNetworkWebhookCatalogue } from './useNetworkWebhookCatalogue'

type Props = {
  slug: string
  endpointId: string
  subscribedEvents: string[]
  onSaved: () => void
}

/**
 * "Événements écoutés", edited in place with the same chips the reading mode shows:
 * "Modifier" lays out the whole catalogue, unsubscribed events with a grey dot that turns
 * green when clicked. "Enregistrer" persists. No dedicated edit page — the sheet is the
 * editor, and no vocabulary switch mid-edit.
 */
export const NetworkWebhookEventsCard = ({
  slug,
  endpointId,
  subscribedEvents,
  onSaved,
}: Props) => {
  const { t } = useTranslation()
  const { catalogue, catalogueGroups, catalogueLoading } =
    useNetworkWebhookCatalogue(slug)
  const labelOf = (value: string) =>
    catalogue.find((entry) => entry.value === value)?.label
  const [updateEndpoint, { loading: saving }] = useMutation(
    UpdateNetworkWebhookEndpointDocument
  )

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<string[]>([])

  const startEditing = () => {
    setDraft([...subscribedEvents])
    setEditing(true)
  }

  const save = async () => {
    try {
      await updateEndpoint({
        variables: { input: { id: endpointId, subscribedEvents: draft } },
      })
      toast.success(t('toasts:network.webhook.save.success'))
      setEditing(false)
      onSaved()
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('toasts:network.webhook.save.error')
      )
    }
  }

  return (
    <Card.Root borderRadius="xl">
      <Card.Header
        flexDirection="row"
        justifyContent="space-between"
        alignItems="center"
        pb={3}
      >
        <Text fontWeight="semibold">
          {t('networks.edit.webhooks.detail.subscribedEvents')}
        </Text>
        {!editing && (
          <Button size="xs" variant="ghost" onClick={startEditing}>
            <LuPencil />
            {t('networks.edit.webhooks.actions.edit')}
          </Button>
        )}
      </Card.Header>
      <Card.Body pt={0}>
        {editing ? (
          catalogueLoading ? (
            <Stack gap={2}>
              <Skeleton height="8" />
              <Skeleton height="8" />
            </Stack>
          ) : (
            <>
              <Stack gap={4}>
                {catalogueGroups.map((group) => (
                  <Stack key={group.category} gap={2}>
                    <Text
                      fontSize="xs"
                      fontWeight="bold"
                      textTransform="uppercase"
                      letterSpacing="wider"
                      color="fg.muted"
                    >
                      {group.categoryLabel}
                    </Text>
                    <Wrap gap={2}>
                      {group.entries.map((entry) => (
                        <WebhookEventChip
                          key={entry.value}
                          value={entry.value}
                          label={entry.label}
                          selected={draft.includes(entry.value)}
                          onToggle={() =>
                            setDraft((current) =>
                              toggleEvent(current, entry.value)
                            )
                          }
                        />
                      ))}
                    </Wrap>
                  </Stack>
                ))}
              </Stack>
              <HStack justify="flex-end" gap={2} mt={4}>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="full"
                  disabled={saving}
                  onClick={() => setEditing(false)}
                >
                  {t('global:cancel')}
                </Button>
                <Button
                  size="sm"
                  colorPalette="brand"
                  borderRadius="full"
                  loading={saving}
                  onClick={() => void save()}
                >
                  <LuCheck />
                  {t('global:save')}
                </Button>
              </HStack>
            </>
          )
        ) : subscribedEvents.length === 0 ? (
          <Text color="fg.muted" fontStyle="italic" fontSize="sm">
            {t('networks.edit.webhooks.detail.noEvents')}
          </Text>
        ) : (
          <Wrap gap={2}>
            {subscribedEvents.map((event) => (
              <WebhookEventChip
                key={event}
                value={event}
                label={labelOf(event)}
              />
            ))}
          </Wrap>
        )}
      </Card.Body>
    </Card.Root>
  )
}
