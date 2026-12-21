import { useEffect, useSyncExternalStore } from 'react'

import { commandRegistry } from './commandRegistry'
import type { Command } from './types'

/**
 * Registers the commands of a component while it is mounted. Pass a memoised array: a new
 * array replaces the previous registration.
 */
export function useRegisterCommands(
  commands: readonly Command[],
  registry = commandRegistry
): void {
  useEffect(() => registry.register(commands), [commands, registry])
}

/** Every registered command, re-rendering on each registration. */
export function useRegisteredCommands(
  registry = commandRegistry
): readonly Command[] {
  return useSyncExternalStore(
    registry.subscribe,
    registry.getSnapshot,
    registry.getSnapshot
  )
}
