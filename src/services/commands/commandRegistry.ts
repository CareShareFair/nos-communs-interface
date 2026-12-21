import type { Command } from './types'

/**
 * Every command the admin offers right now, registered by whoever owns them: the layout
 * (navigation, help), a list page (views, filters, selection), an open preview. Entries are
 * keyed by id; two registrations of the same id stack, the last one wins, and unregistering
 * removes only its own.
 */
export class CommandRegistry {
  /** Registrations, oldest first. */
  private registrations: { token: number; commands: readonly Command[] }[] = []
  private readonly listeners = new Set<() => void>()
  private sequence = 0
  private snapshot: readonly Command[] | null = null

  /** Adds commands; returns the function that removes exactly these. */
  register(commands: readonly Command[]): () => void {
    this.sequence += 1
    const token = this.sequence
    this.registrations = [
      ...this.registrations,
      { token, commands: commands.map(sanitise) },
    ]
    this.notify()
    return () => {
      const before = this.registrations.length
      this.registrations = this.registrations.filter(
        (entry) => entry.token !== token
      )
      if (this.registrations.length !== before) this.notify()
    }
  }

  /** The registered commands, one per id (the latest registration wins), `when` not applied. */
  getSnapshot = (): readonly Command[] => {
    if (!this.snapshot) {
      const byId = new Map<string, Command>()
      for (const { commands } of this.registrations) {
        for (const command of commands) {
          byId.delete(command.id)
          byId.set(command.id, command)
        }
      }
      this.snapshot = [...byId.values()]
    }
    return this.snapshot
  }

  /** The commands available now: their `when` holds. */
  getActive(): Command[] {
    return this.getSnapshot().filter(isActive)
  }

  find(id: string): Command | undefined {
    return this.getSnapshot().find((command) => command.id === id)
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  clear(): void {
    this.registrations = []
    this.notify()
  }

  private notify(): void {
    this.snapshot = null
    this.listeners.forEach((listener) => listener())
  }
}

export const isActive = (command: Command): boolean => {
  try {
    return command.when?.() ?? true
  } catch {
    return false
  }
}

/** A dangerous command keeps no hotkey: a confirmation always stands between key and act. */
const sanitise = (command: Command): Command =>
  command.danger && (command.hotkey !== undefined || command.leaderKey)
    ? { ...command, hotkey: undefined, leaderKey: undefined }
    : command

export const commandRegistry = new CommandRegistry()
