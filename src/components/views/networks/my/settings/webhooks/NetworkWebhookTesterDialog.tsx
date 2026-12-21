import {
  Code,
  Dialog,
  HStack,
  NativeSelect,
  Portal,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSend } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { ClipboardButton, ClipboardRoot } from '@/components/ui/clipboard'
import { Field } from '@/components/ui/field'
import {
  buildCurlCommand,
  type CatalogueEntry,
} from '@/utils/webhooks/webhookUtils'

type Props = {
  open: boolean
  setOpen: (open: boolean) => void
  endpointUrl: string
  catalogue: CatalogueEntry[]
  testing: boolean
  onSend: (eventType: string, payload: string) => Promise<boolean>
}

const TEST_EVENT = 'webhook.test'

/**
 * "Envoyer un événement de test" — pick an event, optionally craft the payload, send it
 * through the real delivery path (same journal row, same signature, same worker). The
 * outcome shows up in the journal a moment later; this dialog only owns the sending.
 */
export const NetworkWebhookTesterDialog = ({
  open,
  setOpen,
  endpointUrl,
  catalogue,
  testing,
  onSend,
}: Props) => {
  const { t } = useTranslation()
  const [eventType, setEventType] = useState<string>(TEST_EVENT)
  const [payload, setPayload] = useState<string>('')
  const [showCurl, setShowCurl] = useState(false)

  const handleSend = async () => {
    const succeeded = await onSend(eventType, payload)
    if (succeeded) setOpen(false)
  }

  return (
    <Dialog.Root
      placement="center"
      size="lg"
      open={open}
      onOpenChange={({ open: next }) => setOpen(next)}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {t('networks.edit.webhooks.tester.title')}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap={4}>
                <Text fontSize="sm" color="fg.muted">
                  {t('networks.edit.webhooks.tester.description')}
                </Text>
                <Field label={t('networks.edit.webhooks.tester.endpoint')}>
                  <Code fontSize="sm" px={2} py={1}>
                    {endpointUrl}
                  </Code>
                </Field>
                <Field label={t('networks.edit.webhooks.tester.event')}>
                  <NativeSelect.Root>
                    <NativeSelect.Field
                      value={eventType}
                      onChange={(event) => setEventType(event.target.value)}
                    >
                      <option value={TEST_EVENT}>
                        {t('networks.edit.webhooks.tester.testEvent')}
                      </option>
                      {catalogue.map((entry) => (
                        <option key={entry.value} value={entry.value}>
                          {entry.value} — {entry.label}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field>
                <Field
                  label={t('networks.edit.webhooks.tester.payload.label')}
                  helperText={t(
                    'networks.edit.webhooks.tester.payload.helperText'
                  )}
                >
                  <Textarea
                    value={payload}
                    onChange={(event) => setPayload(event.target.value)}
                    placeholder='{ "test": true }'
                    fontFamily="mono"
                    fontSize="sm"
                    rows={5}
                  />
                </Field>
                {showCurl && (
                  <Stack gap={1}>
                    <HStack justify="space-between">
                      <Text fontSize="xs" fontWeight="bold" color="fg.muted">
                        cURL
                      </Text>
                      <ClipboardRoot
                        value={buildCurlCommand(
                          endpointUrl,
                          eventType,
                          payload
                        )}
                      >
                        <ClipboardButton size="2xs" variant="ghost" />
                      </ClipboardRoot>
                    </HStack>
                    <Code
                      display="block"
                      whiteSpace="pre"
                      overflowX="auto"
                      p={3}
                      fontSize="xs"
                    >
                      {buildCurlCommand(endpointUrl, eventType, payload)}
                    </Code>
                  </Stack>
                )}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <HStack gap={2}>
                <Button variant="ghost" onClick={() => setShowCurl((v) => !v)}>
                  {t('networks.edit.webhooks.tester.curl')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setOpen(false)}
                  disabled={testing}
                >
                  {t('global:cancel')}
                </Button>
                <Button
                  colorPalette="brand"
                  onClick={handleSend}
                  loading={testing}
                >
                  <LuSend />
                  {t('networks.edit.webhooks.tester.send')}
                </Button>
              </HStack>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
