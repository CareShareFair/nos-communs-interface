import type { ContainerProps } from '@chakra-ui/react'
import {
  CloseButton,
  Container,
  Drawer,
  HStack,
  IconButton,
  Portal,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuAlignRight } from 'react-icons/lu'

import { AssistantGlobalButton } from '@/components/admin/assistant/AssistantGlobalButton'

import { AdminLogo } from './AdminLogo'
import { AdminSidebar } from './AdminSidebar'

export const AdminNavbar = (props: ContainerProps) => {
  const { t } = useTranslation()

  return (
    <Container
      py="2.5"
      background="bg.panel"
      borderBottomWidth="1px"
      {...props}
    >
      <HStack justify="space-between">
        <AdminLogo />
        <HStack gap="1">
          <AssistantGlobalButton compact />
          <Drawer.Root placement="start">
            <Drawer.Trigger asChild>
              <IconButton
                aria-label={t('admin.navigation.openMenu')}
                variant="ghost"
                colorPalette="gray"
              >
                <LuAlignRight />
              </IconButton>
            </Drawer.Trigger>
            <Portal>
              <Drawer.Backdrop _closed={{ pointerEvents: 'none' }} />
              <Drawer.Positioner>
                <Drawer.Content>
                  <Drawer.CloseTrigger asChild>
                    <CloseButton size="sm" colorPalette="gray" />
                  </Drawer.CloseTrigger>
                  <AdminSidebar />
                </Drawer.Content>
              </Drawer.Positioner>
            </Portal>
          </Drawer.Root>
        </HStack>
      </HStack>
    </Container>
  )
}
