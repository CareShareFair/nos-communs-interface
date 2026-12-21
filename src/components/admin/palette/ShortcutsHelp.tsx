import {
  Dialog,
  Heading,
  HStack,
  Kbd,
  Portal,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import { type ReactNode, useId, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'

import { CloseButton } from '@/components/ui/close-button'
import {
  type Command,
  hotkeysOf,
  isActive,
  useRegisteredCommands,
} from '@/services/commands'
import { keyboardShortcutsStore } from '@/services/KeyboardShortcutsStore'

import { HotkeyKbd } from './hotkeyLabels'
import { usePaletteStore } from './paletteStore'

interface Row {
  key: string
  label: string
  keys: ReactNode
}

function Section({ title, rows }: { title: string; rows: Row[] }) {
  const headingId = useId()
  if (rows.length === 0) return null
  return (
    <Stack as="section" gap="2" aria-labelledby={headingId}>
      <Heading as="h3" size="sm" id={headingId}>
        {title}
      </Heading>
      <Stack as="dl" gap="1" borderWidth="1px" rounded="md" p="3">
        {rows.map((row) => (
          <HStack key={row.key} justify="space-between" gap="4" py="1">
            <Text as="dt" fontSize="sm">
              {row.label}
            </Text>
            <Text as="dd" flexShrink={0}>
              {row.keys}
            </Text>
          </HStack>
        ))}
      </Stack>
    </Stack>
  )
}

/** The hotkeys of the page, one row per title (j and ↓ both read « Ligne suivante »). */
const hotkeyRows = (commands: readonly Command[]): Row[] => {
  const byTitle = new Map<string, { key: string; hotkeys: string[] }>()
  for (const command of commands) {
    if (command.id === 'help.shortcuts' || !isActive(command)) continue
    const hotkeys = hotkeysOf(command)
    if (hotkeys.length === 0) continue
    const row = byTitle.get(command.title)
    if (row)
      row.hotkeys.push(...hotkeys.filter((h) => !row.hotkeys.includes(h)))
    else byTitle.set(command.title, { key: command.id, hotkeys })
  }
  return [...byTitle].map(([label, { key, hotkeys }]) => ({
    key,
    label,
    keys: (
      <HStack as="span" gap="2" wrap="wrap" justify="flex-end">
        {hotkeys.map((hotkey) => (
          <HotkeyKbd key={hotkey} hotkey={hotkey} />
        ))}
      </HStack>
    ),
  }))
}

/**
 * « Raccourcis clavier » (`?`): the palette's own keys, the double-Shift letters, and the
 * hotkeys the page on screen offers (the list's j, k, x…, a drawer's Ctrl+Maj+F).
 */
export function ShortcutsHelp() {
  const { t } = useTranslation()
  const open = usePaletteStore((state) => state.helpOpen)
  const closeHelp = usePaletteStore((state) => state.closeHelp)
  const commands = useRegisteredCommands()
  const { contextualShortcuts } = useSyncExternalStore(
    keyboardShortcutsStore.subscribe,
    keyboardShortcutsStore.getState,
    keyboardShortcutsStore.getState
  )
  const K = 'admin:keyboardShortcuts'

  const general: Row[] = [
    {
      key: 'palette',
      label: t(`${K}.openPalette`),
      keys: <HotkeyKbd hotkey="mod+k" />,
    },
    {
      key: 'double-shift',
      label: t(`${K}.doubleShift`),
      keys: (
        <HStack as="span" gap="1">
          <Kbd size="sm">{t(`${K}.keys.shift`)}</Kbd>
          <Kbd size="sm">{t(`${K}.keys.shift`)}</Kbd>
        </HStack>
      ),
    },
    { key: 'help', label: t(`${K}.showHelp`), keys: <HotkeyKbd hotkey="?" /> },
  ]
  const letters: Row[] = commands
    .filter((command) => command.leaderKey && isActive(command))
    .map((command) => ({
      key: command.id,
      label: command.title,
      keys: <HotkeyKbd hotkey={command.leaderKey!} />,
    }))
  const page: Row[] = [
    ...hotkeyRows(commands),
    ...contextualShortcuts.map((shortcut) => ({
      key: shortcut.id,
      label: shortcut.label,
      keys: (
        <HotkeyKbd
          hotkey={[
            shortcut.ctrlKey && 'ctrl',
            shortcut.altKey && 'alt',
            shortcut.metaKey && 'meta',
            shortcut.shiftKey && 'shift',
            shortcut.key,
          ]
            .filter(Boolean)
            .join('+')}
        />
      ),
    })),
  ]

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => !details.open && closeHelp()}
      size="lg"
      scrollBehavior="inside"
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content mx="4">
            <Dialog.Header>
              <Dialog.Title>{t(`${K}.title`)}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="5">
                <Dialog.Description color="fg.muted" fontSize="sm">
                  {t(`${K}.description`)}
                </Dialog.Description>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap="5">
                  <Stack gap="5">
                    <Section title={t(`${K}.general`)} rows={general} />
                    <Section
                      title={t(`${K}.letterNavigation`)}
                      rows={letters}
                    />
                  </Stack>
                  {page.length > 0 ? (
                    <Section title={t(`${K}.page`)} rows={page} />
                  ) : (
                    <Text color="fg.muted" fontSize="sm">
                      {t(`${K}.noContextualShortcuts`)}
                    </Text>
                  )}
                </SimpleGrid>
              </Stack>
            </Dialog.Body>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
