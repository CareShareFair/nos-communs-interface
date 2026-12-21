import { Button, Dialog, Field, Portal, Textarea } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/** The server's bound of an admin's message (`TeamMessages::MAX_MESSAGE`). */
export const SUPPORT_MESSAGE_MAX = 2000

/**
 * An admin's message on behalf of the Communo team (to a booking's parties, to a community's
 * managers). Plain text, sent as typed. `textKey` names the dialog's texts (`title`, `label`,
 * `help`, `send`).
 */
export function SupportMessageDialog({
  textKey: T,
  open,
  onClose,
  onSend,
  sending,
}: {
  textKey: string
  open: boolean
  onClose: () => void
  /** Resolves true once sent: the dialog then closes and forgets the text. */
  onSend: (message: string) => Promise<boolean>
  sending: boolean
}) {
  const { t } = useTranslation()
  const [message, setMessage] = useState('')
  const close = () => {
    if (sending) return
    setMessage('')
    onClose()
  }

  return (
    <Dialog.Root
      placement="center"
      open={open}
      onOpenChange={(details) => !details.open && close()}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{t(`${T}.title`)}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Field.Root required>
                <Field.Label>{t(`${T}.label`)}</Field.Label>
                <Textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={SUPPORT_MESSAGE_MAX}
                  rows={6}
                  autoFocus
                />
                <Field.HelperText>{t(`${T}.help`)}</Field.HelperText>
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" onClick={close} disabled={sending}>
                {t('global:cancel')}
              </Button>
              <Button
                colorPalette="blue"
                loading={sending}
                disabled={message.trim() === ''}
                onClick={async () => {
                  if (await onSend(message)) {
                    setMessage('')
                    onClose()
                  }
                }}
              >
                {t(`${T}.send`)}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
