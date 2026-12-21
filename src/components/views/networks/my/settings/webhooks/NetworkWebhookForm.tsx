import {
  Card,
  HStack,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import {
  type CatalogueGroup,
  isValidWebhookUrl,
  MAX_ATTEMPTS_CHOICES,
  normalizeWebhookUrl,
} from '@/utils/webhooks/webhookUtils'

import { NetworkWebhookEventPicker } from './NetworkWebhookEventPicker'

export type NetworkWebhookFormValues = {
  label: string
  url: string
  subscribedEvents: string[]
  maxAttempts: number
  autoDisableOnFailure: boolean
  enabled: boolean
}

export const EMPTY_NETWORK_WEBHOOK_FORM: NetworkWebhookFormValues = {
  label: '',
  url: '',
  subscribedEvents: [],
  maxAttempts: 5,
  autoDisableOnFailure: true,
  enabled: true,
}

type Props = {
  initial: NetworkWebhookFormValues
  groups: CatalogueGroup[]
  catalogueLoading: boolean
  saving: boolean
  submitLabel: string
  onSubmit: (values: NetworkWebhookFormValues) => Promise<boolean>
  onCancel: () => void
}

/**
 * Destination / fiabilité / événements — the create & edit form, as full-page cards (not a
 * dialog: the event picker needs the room). No secret field here on purpose: secrets are
 * minted server-side and shown once, and rotation lives on the endpoint sheet.
 */
export const NetworkWebhookForm = ({
  initial,
  groups,
  catalogueLoading,
  saving,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) => {
  const { t } = useTranslation()
  const [values, setValues] = useState<NetworkWebhookFormValues>(initial)
  const [submitted, setSubmitted] = useState(false)

  const labelInvalid = submitted && values.label.trim() === ''
  const urlInvalid = submitted && !isValidWebhookUrl(values.url)

  const handleSubmit = async () => {
    setSubmitted(true)
    // A missing protocol is an intent, not a mistake: complete it instead of refusing.
    const next = { ...values, url: normalizeWebhookUrl(values.url) }
    setValues(next)
    if (next.label.trim() === '' || !isValidWebhookUrl(next.url)) return
    await onSubmit(next)
  }

  return (
    <Stack gap={6}>
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6} alignItems="start">
        <Stack gap={6}>
          <Card.Root>
            <Card.Header>
              <Text fontWeight="semibold">
                {t('networks.edit.webhooks.form.destination')}
              </Text>
            </Card.Header>
            <Card.Body>
              <Stack gap={4}>
                {/* errorText only when invalid: the ui Field treats its mere presence as invalid. */}
                <Field
                  label={t('networks.edit.webhooks.form.url.label')}
                  required
                  invalid={urlInvalid}
                  errorText={
                    urlInvalid
                      ? t('networks.edit.webhooks.form.url.invalid')
                      : undefined
                  }
                  helperText={t('networks.edit.webhooks.form.url.helperText')}
                >
                  <Input
                    value={values.url}
                    fontFamily="mono"
                    placeholder="https://hooks.example.org/communo"
                    onChange={(event) =>
                      setValues((previous) => ({
                        ...previous,
                        url: event.target.value,
                      }))
                    }
                  />
                </Field>
                <Field
                  label={t('networks.edit.webhooks.form.label.label')}
                  required
                  invalid={labelInvalid}
                  errorText={
                    labelInvalid
                      ? t('networks.edit.webhooks.form.label.invalid')
                      : undefined
                  }
                >
                  <Input
                    value={values.label}
                    placeholder={t(
                      'networks.edit.webhooks.form.label.placeholder'
                    )}
                    onChange={(event) =>
                      setValues((previous) => ({
                        ...previous,
                        label: event.target.value,
                      }))
                    }
                  />
                </Field>
              </Stack>
            </Card.Body>
          </Card.Root>

          <Card.Root>
            <Card.Header>
              <Text fontWeight="semibold">
                {t('networks.edit.webhooks.form.reliability')}
              </Text>
            </Card.Header>
            <Card.Body>
              <Stack gap={4}>
                <Field
                  label={t('networks.edit.webhooks.form.maxAttempts.label')}
                >
                  <NativeSelect.Root>
                    <NativeSelect.Field
                      value={String(values.maxAttempts)}
                      onChange={(event) =>
                        setValues((previous) => ({
                          ...previous,
                          maxAttempts: Number(event.target.value),
                        }))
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
                </Field>
                <Switch
                  checked={values.autoDisableOnFailure}
                  onCheckedChange={({ checked }) =>
                    setValues((previous) => ({
                      ...previous,
                      autoDisableOnFailure: checked,
                    }))
                  }
                >
                  <Stack gap={0}>
                    <Text fontSize="sm">
                      {t('networks.edit.webhooks.form.autoDisable.label')}
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      {t('networks.edit.webhooks.form.autoDisable.helperText')}
                    </Text>
                  </Stack>
                </Switch>
                <Switch
                  checked={values.enabled}
                  onCheckedChange={({ checked }) =>
                    setValues((previous) => ({ ...previous, enabled: checked }))
                  }
                >
                  {t('networks.edit.webhooks.form.enabled.label')}
                </Switch>
              </Stack>
            </Card.Body>
          </Card.Root>
        </Stack>

        <Card.Root>
          <Card.Header>
            <HStack justify="space-between">
              <Text fontWeight="semibold">
                {t('networks.edit.webhooks.form.events')}
              </Text>
              <Text fontSize="sm" color="fg.muted">
                {t('networks.edit.webhooks.form.selectedCount', {
                  count: values.subscribedEvents.length,
                })}
              </Text>
            </HStack>
          </Card.Header>
          <Card.Body>
            <NetworkWebhookEventPicker
              groups={groups}
              loading={catalogueLoading}
              selected={values.subscribedEvents}
              onChange={(subscribedEvents) =>
                setValues((previous) => ({ ...previous, subscribedEvents }))
              }
            />
          </Card.Body>
        </Card.Root>
      </SimpleGrid>

      <HStack justify="flex-end" gap={3}>
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          {t('global:cancel')}
        </Button>
        <Button colorPalette="brand" onClick={handleSubmit} loading={saving}>
          <LuCheck />
          {submitLabel}
        </Button>
      </HStack>
    </Stack>
  )
}
