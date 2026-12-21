import { Alert, Dialog, HStack, Portal, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  ClipboardIconButton,
  ClipboardInput,
  ClipboardRoot,
} from '@/components/ui/clipboard'
import { InputGroup } from '@/components/ui/input-group'

type Props = {
  /** The plaintext, present exactly once — the dialog closes and it is gone for good. */
  secret: string | null
  onDismiss: () => void
}

/**
 * "Copiez-le maintenant : il ne sera plus jamais affiché." The one and only moment a signing
 * secret is visible — the API refuses to serialise the stored value, by design.
 */
export const NetworkWebhookSecretRevealDialog = ({
  secret,
  onDismiss,
}: Props) => {
  const { t } = useTranslation()

  return (
    <Dialog.Root
      placement="center"
      open={secret !== null}
      onOpenChange={({ open }) => {
        if (!open) onDismiss()
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {t('networks.edit.webhooks.secret.revealTitle')}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap={4}>
                <Text fontSize="sm" color="fg.muted">
                  {t('networks.edit.webhooks.secret.revealDescription')}
                </Text>
                {secret !== null && (
                  <ClipboardRoot value={secret} width="full">
                    <InputGroup
                      width="full"
                      endElement={<ClipboardIconButton me="-2" />}
                    >
                      <ClipboardInput
                        fontFamily="mono"
                        fontSize="sm"
                        readOnly
                      />
                    </InputGroup>
                  </ClipboardRoot>
                )}
                <Alert.Root status="warning">
                  <Alert.Indicator />
                  <Alert.Description fontSize="sm">
                    {t('networks.edit.webhooks.secret.revealWarning')}
                  </Alert.Description>
                </Alert.Root>
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <HStack>
                <Button colorPalette="brand" onClick={onDismiss}>
                  {t('networks.edit.webhooks.secret.revealDone')}
                </Button>
              </HStack>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
