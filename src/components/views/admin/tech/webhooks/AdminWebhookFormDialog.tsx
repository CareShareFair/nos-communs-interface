import {
  Button,
  Dialog,
  Input,
  Portal,
  Stack,
  Text,
  Wrap,
} from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  type CatalogueGroup,
  isValidWebhookUrl,
  toggleEvent,
} from '@/utils/webhooks/webhookUtils'

import {
  EMPTY_WEBHOOK_FORM,
  type WebhookEndpointRow,
  type WebhookFormValues,
} from './useAdminWebhooks'

type Props = {
  open: boolean
  setOpen: (open: boolean) => void
  /** Null when creating. */
  endpoint: WebhookEndpointRow | null
  catalogueGroups: CatalogueGroup[]
  catalogueLoading: boolean
  saving: boolean
  onSubmit: (values: WebhookFormValues) => Promise<boolean>
}

/**
 * Create/edit form for one webhook endpoint.
 *
 * Two things it is careful about:
 *
 *  - **The secret field always starts empty**, including when editing. The API cannot return
 *    it, so pre-filling would be a lie; and leaving it empty on save means "keep the stored
 *    one" — the alternative would wipe a working endpoint on any unrelated edit. The helper
 *    text says exactly that, because an operator cannot guess it.
 *  - **The event checkboxes come from the API catalogue**, grouped by the category the API
 *    provides. No list of events is retyped here, so one added server-side appears on its own.
 */
export const AdminWebhookFormDialog = ({
  open,
  setOpen,
  endpoint,
  catalogueGroups,
  catalogueLoading,
  saving,
  onSubmit,
}: Props) => {
  const { t } = useTranslation()
  const [values, setValues] = useState<WebhookFormValues>(EMPTY_WEBHOOK_FORM)
  const [submitted, setSubmitted] = useState(false)

  const isEditing = endpoint !== null

  useEffect(() => {
    if (!open) return

    setSubmitted(false)
    setValues(
      endpoint
        ? {
            label: endpoint.label,
            url: endpoint.url,
            // Never pre-filled — see the note above.
            secret: '',
            subscribedEvents: [...endpoint.subscribedEvents],
            enabled: endpoint.enabled,
          }
        : EMPTY_WEBHOOK_FORM
    )
  }, [endpoint, open])

  const labelInvalid = submitted && values.label.trim() === ''
  const urlInvalid = submitted && !isValidWebhookUrl(values.url)
  // A secret is required to create, optional to update.
  const secretInvalid = submitted && !isEditing && values.secret.trim() === ''

  const handleSubmit = async () => {
    setSubmitted(true)
    if (
      values.label.trim() === '' ||
      !isValidWebhookUrl(values.url) ||
      (!isEditing && values.secret.trim() === '')
    ) {
      return
    }

    const succeeded = await onSubmit(values)
    if (succeeded) setOpen(false)
  }

  return (
    <Dialog.Root
      placement="center"
      size="lg"
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {isEditing
                  ? t('admin:tech.webhooks.form.editTitle')
                  : t('admin:tech.webhooks.form.createTitle')}
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <Stack gap="5">
                <Field
                  label={t('admin:tech.webhooks.form.label')}
                  required
                  invalid={labelInvalid}
                  errorText={
                    labelInvalid
                      ? t('admin:tech.webhooks.form.labelRequired')
                      : undefined
                  }
                >
                  <Input
                    value={values.label}
                    placeholder={t('admin:tech.webhooks.form.labelPlaceholder')}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        label: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field
                  label={t('admin:tech.webhooks.form.url')}
                  required
                  invalid={urlInvalid}
                  helperText={t('admin:tech.webhooks.form.urlHelper')}
                  errorText={
                    urlInvalid
                      ? t('admin:tech.webhooks.form.urlInvalid')
                      : undefined
                  }
                >
                  <Input
                    value={values.url}
                    placeholder="https://exemple.fr/webhooks/communo"
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        url: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Field
                  label={t('admin:tech.webhooks.form.secret')}
                  required={!isEditing}
                  invalid={secretInvalid}
                  helperText={
                    isEditing
                      ? t('admin:tech.webhooks.form.secretHelperEdit')
                      : t('admin:tech.webhooks.form.secretHelperCreate')
                  }
                  errorText={
                    secretInvalid
                      ? t('admin:tech.webhooks.form.secretRequired')
                      : undefined
                  }
                >
                  <PasswordInput
                    value={values.secret}
                    autoComplete="new-password"
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        secret: event.target.value,
                      }))
                    }
                  />
                </Field>

                <Stack gap="3">
                  <Text fontWeight="medium">
                    {t('admin:tech.webhooks.form.events')}
                  </Text>
                  <Text color="fg.muted" fontSize="sm">
                    {t('admin:tech.webhooks.form.eventsHelper')}
                  </Text>

                  {/*
                    Without this, an admin opening the dialog before the query resolves sees no
                    events at all and can save an endpoint subscribed to nothing — which then
                    looks configured and delivers nothing.
                  */}
                  {catalogueLoading && (
                    <Stack gap="2">
                      <Skeleton height="6" />
                      <Skeleton height="6" />
                    </Stack>
                  )}

                  {!catalogueLoading && catalogueGroups.length === 0 && (
                    <Text color="fg.muted" fontStyle="italic">
                      {t('admin:tech.webhooks.form.eventsUnavailable')}
                    </Text>
                  )}

                  {catalogueGroups.map((group) => (
                    <Stack key={group.category} gap="2">
                      <Text fontSize="sm" fontWeight="medium" color="fg.muted">
                        {group.categoryLabel}
                      </Text>
                      <Wrap gap="3">
                        {group.entries.map((entry) => (
                          <Checkbox
                            key={entry.value}
                            checked={values.subscribedEvents.includes(
                              entry.value
                            )}
                            onCheckedChange={() =>
                              setValues((current) => ({
                                ...current,
                                subscribedEvents: toggleEvent(
                                  current.subscribedEvents,
                                  entry.value
                                ),
                              }))
                            }
                          >
                            {entry.label}
                          </Checkbox>
                        ))}
                      </Wrap>
                    </Stack>
                  ))}
                </Stack>

                <Switch
                  checked={values.enabled}
                  onCheckedChange={(details) =>
                    setValues((current) => ({
                      ...current,
                      enabled: details.checked,
                    }))
                  }
                >
                  {t('admin:tech.webhooks.form.enabled')}
                </Switch>
              </Stack>
            </Dialog.Body>

            <Dialog.Footer>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t('global:cancel')}
              </Button>
              <Button
                colorPalette="brand"
                loading={saving}
                onClick={() => void handleSubmit()}
              >
                {t('global:save')}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
