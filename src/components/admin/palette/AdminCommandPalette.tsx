import { useApolloClient } from '@apollo/client/react'
import {
  type CommandLoadDetails,
  HStack,
  Kbd,
  Text,
  useCommandCollection,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { Command, CommandDialog } from '@/components/ui/command'
import { communityPeekHref } from '@/components/admin/communities/communityLinks'
import { networkPeekHref } from '@/components/admin/networks/networkLinks'
import { useTracking } from '@/hooks/useTracking'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'
import { COMMAND_GROUPS, useRegisteredCommands } from '@/services/commands'

import { PaletteHint } from './hotkeyLabels'
import {
  commandItems,
  firstHotkey,
  type PaletteItem,
  recordItems,
} from './paletteItems'
import { usePaletteStore } from './paletteStore'
import { type FoundRecord, searchRecords } from './recordsSearch'
import { useAdminNavigationCommands } from './useAdminNavigationCommands'
import { useAdminPaletteKeys } from './useAdminPaletteKeys'

/** Past this, a command waiting for the palette's exit animation runs anyway. */
const RUN_FALLBACK_MS = 400

/** The path that opens a record found by the palette: its list, with its preview open. */
export function recordPath(record: FoundRecord): string {
  switch (record.kind) {
    case 'user':
      return `${AdminRoutes.Users}?peek=${encodeURIComponent(record.id)}`
    case 'community':
      return communityPeekHref(record.id)
    case 'network':
      return networkPeekHref(record.id)
  }
}

/**
 * The admin command palette (Ctrl/Cmd+K, or a double-Shift then a letter): the registered
 * commands of the page (navigation, help, the list's views, filters and selection) and the
 * users, communities and networks matching what is typed. A command runs once the palette has
 * closed.
 */
export function AdminCommandPalette() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const client = useApolloClient()
  const { captureEvent } = useTracking()
  const { open, openings, closePalette } = usePaletteStore()

  useAdminNavigationCommands()
  const commands = useRegisteredCommands()

  // A command chosen in the palette waits for the dialog to be gone.
  const pending = useRef<(() => void) | null>(null)
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flush = useCallback(() => {
    if (fallback.current) clearTimeout(fallback.current)
    fallback.current = null
    const run = pending.current
    pending.current = null
    run?.()
  }, [])
  const runAfterClose = useCallback(
    (run: () => void) => {
      pending.current = run
      usePaletteStore.getState().closePalette()
      if (fallback.current) clearTimeout(fallback.current)
      fallback.current = setTimeout(flush, RUN_FALLBACK_MS)
    },
    [flush]
  )
  useEffect(
    () => () => {
      if (fallback.current) clearTimeout(fallback.current)
    },
    []
  )

  const { letterActive } = useAdminPaletteKeys({ runAfterClose })

  // One event per opening (`openings` changes at each one, whatever the source).
  useEffect(() => {
    const { open: isOpen, source: from } = usePaletteStore.getState()
    if (isOpen && from) captureEvent('command_palette_opened', { source: from })
  }, [openings, captureEvent])

  const select = useCallback(
    (item: PaletteItem) => {
      captureEvent('command_executed', { id: item.commandId })
      pending.current = item.run
      if (fallback.current) clearTimeout(fallback.current)
      fallback.current = setTimeout(flush, RUN_FALLBACK_MS)
    },
    [captureEvent, flush]
  )

  // `when` is read as the palette opens: the list's state at that moment.
  const initialItems = useMemo(
    () =>
      open
        ? commandItems(commands, firstHotkey).map((item) => ({
            ...item,
            onSelect: () => select(item),
          }))
        : [],
    [open, commands, select]
  )

  const load = useCallback(
    async ({ query, signal }: CommandLoadDetails<PaletteItem>) => {
      const records = await searchRecords(client, query, signal)
      return recordItems(
        records,
        (record) => navigate(recordPath(record)),
        (record) => t(`admin:palette.records.${record.kind}`)
      ).map((item) => ({ ...item, onSelect: () => select(item) }))
    },
    [client, navigate, t, select]
  )

  const collection = useCommandCollection<PaletteItem>({
    initialItems,
    load,
    groupBy: (item) => item.group,
    groupSort: [...COMMAND_GROUPS],
  })

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closePalette()
      }}
      onExitComplete={flush}
      source={collection}
      title={t('admin:palette.title')}
      description={t('admin:palette.description')}
      placeholder={t('admin:palette.placeholder')}
      emptyText={t('admin:palette.empty')}
      loadingText={t('admin:palette.loading')}
      groupLabel={(group) => t(`admin:palette.groups.${group}`)}
      banner={
        letterActive ? (
          <Text
            role="status"
            px="3"
            py="2"
            fontSize="xs"
            bg="blue.subtle"
            color="blue.fg"
          >
            {t('admin:palette.leaderHint')}
          </Text>
        ) : null
      }
      renderItem={(item) => (
        <>
          {item.icon && <item.icon aria-hidden />}
          <Command.ItemText highlight>{item.label}</Command.ItemText>
          {item.detail && (
            <Text as="span" fontSize="xs" color="fg.muted" truncate>
              {item.detail}
            </Text>
          )}
          {item.hint && <PaletteHint hotkey={item.hint} />}
        </>
      )}
      footer={
        <HStack gap="4" wrap="wrap">
          <HStack gap="1">
            <Kbd size="sm">↑↓</Kbd>
            <span>{t('admin:palette.footer.navigate')}</span>
          </HStack>
          <HStack gap="1">
            <Kbd size="sm">{t('admin:keyboardShortcuts.keys.enter')}</Kbd>
            <span>{t('admin:palette.footer.run')}</span>
          </HStack>
          <HStack gap="1">
            <Kbd size="sm">{t('admin:keyboardShortcuts.keys.escape')}</Kbd>
            <span>{t('admin:palette.footer.close')}</span>
          </HStack>
        </HStack>
      }
    />
  )
}
