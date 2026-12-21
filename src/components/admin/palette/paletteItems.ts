import type { CommandItem } from '@chakra-ui/react'
import type { ComponentType } from 'react'

import {
  type Command,
  type CommandGroup,
  hotkeysOf,
  isActive,
} from '@/services/commands'

import type { FoundRecord } from './recordsSearch'

export interface PaletteItem extends CommandItem {
  value: string
  label: string
  group: CommandGroup
  /** Sent with `command_executed`: never a record's id. */
  commandId: string
  icon?: ComponentType
  /** The keys shown at the end of the item (its hotkey, its double-Shift letter). */
  hint?: string
  detail?: string
  run: () => void
}

/** What the palette lists of the registered commands: those available, not the bare shortcuts. */
export function commandItems(
  commands: readonly Command[],
  hintOf: (command: Command) => string | undefined
): PaletteItem[] {
  return commands
    .filter((command) => !command.hidden && isActive(command))
    .map((command) => ({
      value: `command:${command.id}`,
      label: command.title,
      keywords: command.keywords ? [...command.keywords] : undefined,
      group: command.group,
      commandId: command.id,
      icon: command.icon,
      hint: hintOf(command),
      run: command.run,
    }))
}

/** The first hotkey of a command, or its double-Shift letter. */
export const firstHotkey = (command: Command): string | undefined =>
  hotkeysOf(command)[0] ?? command.leaderKey

export function recordItems(
  records: readonly FoundRecord[],
  open: (record: FoundRecord) => void,
  kindLabel: (record: FoundRecord) => string
): PaletteItem[] {
  return records.map((record) => ({
    value: `record:${record.kind}:${record.id}`,
    label: record.label,
    group: 'records',
    commandId: `records.${record.kind}`,
    detail: [kindLabel(record), record.detail].filter(Boolean).join(' · '),
    run: () => open(record),
  }))
}
