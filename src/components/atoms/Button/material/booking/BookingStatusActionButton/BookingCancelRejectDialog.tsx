import { Text, Textarea, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  action: 'cancel' | 'reject'
  onConfirm: (message: string) => void
  loading?: boolean
}

export const BookingCancelRejectDialog = ({
  open,
  onOpenChange,
  action,
  onConfirm,
  loading,
}: Props) => {
  const { t } = useTranslation()
  const [message, setMessage] = useState('')

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setMessage('')
    }
    onOpenChange(next)
  }

  const handleConfirm = () => {
    onConfirm(message)
    setMessage('')
  }

  return (
    <DialogRoot
      open={open}
      onOpenChange={(e: { open: boolean }) => handleOpenChange(e.open)}
      placement="center"
      role="alertdialog"
    >
      <DialogContent>
        <DialogHeader>
          <Text fontWeight="bold">
            {t(`pooling.booking.cancelRejectDialog.${action}.title`)}
          </Text>
        </DialogHeader>
        <DialogBody>
          <VStack align="stretch" gap={3}>
            <Text fontSize="sm" color="fg.muted">
              {t(`pooling.booking.cancelRejectDialog.${action}.description`)}
            </Text>
            <Textarea
              placeholder={t(
                'pooling.booking.cancelRejectDialog.messagePlaceholder'
              )}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              resize="vertical"
            />
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            {t('global:cancel')}
          </Button>
          <Button colorPalette="red" loading={loading} onClick={handleConfirm}>
            {t(`pooling.booking.action`, { context: action })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
