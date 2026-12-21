import { Button, Dialog, Portal, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { ProgressBar, ProgressRoot } from '@/components/ui/progress'

export const ConfirmDialog = ({
  title,
  description,
  onConfirm,
  open,
  setOpen,
  isActive,
  progress,
  progressText = '',
  confirmLabelKey = 'global:delete',
  confirmColorPalette = 'red',
}: {
  title: string
  description: string
  progressText?: string
  /** i18n key for the primary action (default: delete). */
  confirmLabelKey?: string
  confirmColorPalette?: string
  onConfirm: () => void
  open: boolean
  setOpen: (open: boolean) => void
  isActive: boolean
  progress: {
    completed: number
    total: number
    percentage: number
  }
}) => {
  const { t } = useTranslation()
  return (
    <Dialog.Root
      placement="center"
      open={open}
      onOpenChange={(details) => {
        setOpen(details.open)
      }}
    >
      <Portal>
        <Dialog.Backdrop _closed={{ pointerEvents: 'none' }} />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{title}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Dialog.Description>{description}</Dialog.Description>
              {isActive && (
                <VStack mt={4} gap={2}>
                  <Text fontSize="sm" color="gray.600">
                    {t(progressText, {
                      completed: progress.completed,
                      total: progress.total,
                    })}
                  </Text>
                  <ProgressRoot
                    value={progress.percentage}
                    size="sm"
                    colorPalette="red"
                    w="100%"
                  >
                    <ProgressBar />
                  </ProgressRoot>
                </VStack>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isActive}
              >
                {t('global:cancel')}
              </Button>
              <Button
                colorPalette={confirmColorPalette}
                onClick={onConfirm}
                loading={isActive}
              >
                {t(confirmLabelKey)}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
