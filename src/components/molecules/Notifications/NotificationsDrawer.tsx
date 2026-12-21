import { Drawer, Portal } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { CloseButton } from '@/components/ui/close-button'

import { NotificationsList } from './NotificationsList'

export interface NotificationsDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NotificationsDrawer({
  open,
  onOpenChange,
}: NotificationsDrawerProps) {
  const { t } = useTranslation('notifications')

  return (
    <Drawer.Root
      open={open}
      onOpenChange={({ open: o }) => onOpenChange(o)}
      placement="end"
      size="md"
    >
      <Portal>
        <Drawer.Backdrop _closed={{ pointerEvents: 'none' }} />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>{t('title')}</Drawer.Title>
              <Drawer.CloseTrigger asChild>
                <CloseButton size="sm" colorPalette="gray" />
              </Drawer.CloseTrigger>
            </Drawer.Header>
            <Drawer.Body overflowY="auto" p={0}>
              <NotificationsList />
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
