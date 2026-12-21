import {
  Button,
  Drawer,
  HStack,
  Kbd,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilter, LuX, LuZap } from 'react-icons/lu'

import { KeyboardShortcutBadge } from '@/components/atoms/Badge'
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut'

interface AdminFilterDrawerProps {
  /** Drawer title */
  title: string
  /** Open / closed */
  isOpen: boolean
  /** Close handler */
  onClose: () => void
  /** Toggle handler (optional, for keyboard shortcut) */
  onToggle?: () => void
  /** Filter fields */
  children: ReactNode
  /** Reset handler */
  onReset: () => void
  /** Drawer size */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  /** Loading state */
  isLoading?: boolean
  /** Custom reset button label */
  resetLabel?: string
  /** Reset button color palette */
  resetColorPalette?: string
}

export const AdminFilterDrawer = ({
  title,
  isOpen,
  onClose,
  onToggle,
  children,
  onReset,
  size = 'md',
  isLoading = false,
  resetLabel,
  resetColorPalette = 'red',
}: AdminFilterDrawerProps) => {
  const { t } = useTranslation()

  useKeyboardShortcut({
    key: 'F',
    ctrlKey: true,
    shiftKey: true,
    onTrigger: () => {
      if (onToggle) {
        onToggle()
      } else if (isOpen) {
        onClose()
      }
    },
    label: t('admin:shortcuts.toggleFilter'),
  })

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={({ open: nextOpen }) => {
        if (!nextOpen) onClose()
      }}
      placement="end"
      size={size}
    >
      <Portal>
        {/*
          During exit animation the backdrop fades to opacity 0 but stays mounted; without
          pointer-events: none it still captures all clicks until unmount (Ark presence).
        */}
        <Drawer.Backdrop _closed={{ pointerEvents: 'none' }} />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>
                <HStack gap="2">
                  <LuFilter />
                  <Text>{title}</Text>
                </HStack>
              </Drawer.Title>
              <HStack gap="3" mr="10">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onReset}
                  disabled={isLoading}
                  colorPalette={resetColorPalette}
                >
                  <LuX />
                  {resetLabel || t('admin:actions.reset')}
                </Button>
                <Drawer.CloseTrigger asChild>
                  <Button variant="ghost" size="sm" ml="2">
                    <LuX />
                  </Button>
                </Drawer.CloseTrigger>
              </HStack>
            </Drawer.Header>

            <Drawer.Body>
              <Stack gap="6">{children}</Stack>
            </Drawer.Body>

            <Drawer.Footer>
              <HStack justify="space-between" align="center" w="full">
                <KeyboardShortcutBadge
                  tooltipContent={
                    <HStack gap="1">
                      <Kbd>{t('admin:keyboardShortcuts.keys.ctrl')}</Kbd>
                      <Text>+</Text>
                      <Kbd>{t('admin:keyboardShortcuts.keys.shift')}</Kbd>
                      <Text>+</Text>
                      <Kbd>F</Kbd>
                    </HStack>
                  }
                  icon={<LuZap />}
                />
                <Text fontSize="sm" color="fg.muted">
                  {t('admin:shortcuts.closeDrawer')}
                </Text>
              </HStack>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
