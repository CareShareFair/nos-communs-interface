import { HStack, Kbd } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Command } from '@/components/ui/command'
import { hotkeyLabelParts, isMacPlatform } from '@/services/commands'

/** How each named key reads: « Maj », « Entrée », « ↓ ». */
export function useHotkeyLabels(): Record<string, string> {
  const { t } = useTranslation()
  return useMemo(
    () => ({
      ctrl: t('admin:keyboardShortcuts.keys.ctrl'),
      shift: t('admin:keyboardShortcuts.keys.shift'),
      alt: t('admin:keyboardShortcuts.keys.alt'),
      meta: isMacPlatform() ? '⌘' : t('admin:keyboardShortcuts.keys.meta'),
      enter: t('admin:keyboardShortcuts.keys.enter'),
      escape: t('admin:keyboardShortcuts.keys.escape'),
      space: t('admin:keyboardShortcuts.keys.space'),
      arrowdown: '↓',
      arrowup: '↑',
      arrowleft: '←',
      arrowright: '→',
    }),
    [t]
  )
}

/** The keys of a hotkey at the end of a palette item. */
export function PaletteHint({ hotkey }: { hotkey: string }) {
  const labels = useHotkeyLabels()
  return (
    <>
      {hotkeyLabelParts(hotkey, labels).map((part, index) => (
        <Command.ItemCommand key={index}>{part}</Command.ItemCommand>
      ))}
    </>
  )
}

/** The keys of a hotkey as `<kbd>` badges, e.g. in the shortcuts help. */
export function HotkeyKbd({ hotkey }: { hotkey: string }) {
  const labels = useHotkeyLabels()
  return (
    <HStack gap="1" as="span">
      {hotkeyLabelParts(hotkey, labels).map((part, index) => (
        <Kbd key={index} size="sm">
          {part}
        </Kbd>
      ))}
    </HStack>
  )
}
