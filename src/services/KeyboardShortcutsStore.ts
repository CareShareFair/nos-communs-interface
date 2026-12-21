import {
  hasCommandModifier,
  isComposing,
  isEditableTarget,
} from './commands/keyboardGuards'

export interface KeyboardShortcut {
  id: string
  key: string
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  label: string
  description?: string
  onTrigger: () => void
  preventDefault?: boolean
  category?: 'contextual'
}

export type KeyboardShortcutInput = Omit<KeyboardShortcut, 'id'>

export interface KeyboardShortcutsState {
  contextualShortcuts: KeyboardShortcut[]
}

export interface KeyboardShortcutsStoreOptions {
  /** Clock used to time the double-Shift; injectable for tests. */
  now?: () => number
}

/** Two Shift presses closer than this make a double-Shift. */
export const DOUBLE_SHIFT_WINDOW_MS = 500

const toCombo = (shortcut: {
  key: string
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
}): string => {
  const parts: string[] = []
  if (shortcut.ctrlKey) parts.push('ctrl')
  if (shortcut.shiftKey) parts.push('shift')
  if (shortcut.altKey) parts.push('alt')
  if (shortcut.metaKey) parts.push('meta')
  parts.push(shortcut.key.toLowerCase())
  return parts.join('+')
}

/**
 * Key combos registered by components (Ctrl+Shift+F on the filter drawers) and the
 * double-Shift detector, whose listeners (the admin command palette) decide what it opens.
 * The palette and its letter navigation live in `services/commands` and
 * `components/admin/palette`.
 */
export class KeyboardShortcutsStore {
  private readonly now: () => number

  /** Contextual shortcuts, by id. */
  private readonly entries = new Map<string, KeyboardShortcut>()
  /** Ids registered on each key combo, oldest first: the last one is active. */
  private readonly comboStacks = new Map<string, string[]>()
  private readonly listeners = new Set<() => void>()
  private readonly doubleShiftListeners = new Set<() => void>()

  /** Time of a first Shift tap still waiting for its second one. */
  private lastShiftPressAt: number | null = null

  private sequence = 0
  private isListening = false
  private snapshot: KeyboardShortcutsState | null = null

  constructor({ now = () => Date.now() }: KeyboardShortcutsStoreOptions = {}) {
    this.now = now
  }

  registerShortcut(shortcut: KeyboardShortcutInput): string {
    const combo = toCombo(shortcut)
    this.sequence += 1
    const id = `contextual-${combo}-${this.sequence}`

    this.entries.set(id, { ...shortcut, id, category: 'contextual' })
    this.comboStacks.set(combo, [...(this.comboStacks.get(combo) ?? []), id])
    this.syncDocumentListener()
    this.notifyListeners()
    return id
  }

  unregisterShortcut(id: string): void {
    const shortcut = this.entries.get(id)
    if (!shortcut) return

    this.entries.delete(id)
    const combo = toCombo(shortcut)
    const stack = (this.comboStacks.get(combo) ?? []).filter(
      (entryId) => entryId !== id
    )
    if (stack.length > 0) {
      this.comboStacks.set(combo, stack)
    } else {
      this.comboStacks.delete(combo)
    }
    this.syncDocumentListener()
    this.notifyListeners()
  }

  /** Called on each double-Shift typed outside a field; returns the unsubscribe. */
  onDoubleShift(listener: () => void): () => void {
    this.doubleShiftListeners.add(listener)
    this.syncDocumentListener()
    return () => {
      this.doubleShiftListeners.delete(listener)
      this.syncDocumentListener()
    }
  }

  /** The active shortcut of each combo: the one a key press triggers. */
  getContextualShortcuts(): KeyboardShortcut[] {
    const active: KeyboardShortcut[] = []
    this.comboStacks.forEach((stack) => {
      const shortcut = this.entries.get(stack[stack.length - 1])
      if (shortcut) active.push(shortcut)
    })
    return active
  }

  /** Stable between two changes, so it can feed `useSyncExternalStore`. */
  getState = (): KeyboardShortcutsState => {
    if (!this.snapshot) {
      this.snapshot = { contextualShortcuts: this.getContextualShortcuts() }
    }
    return this.snapshot
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Drops every registration and the document listener. */
  destroy(): void {
    this.entries.clear()
    this.comboStacks.clear()
    this.listeners.clear()
    this.doubleShiftListeners.clear()
    this.snapshot = null
    this.syncDocumentListener()
  }

  /**
   * Listens to the document only while a shortcut or a double-Shift listener is registered,
   * and never at module load (no `document` on the server).
   */
  private syncDocumentListener(): void {
    if (typeof document === 'undefined') return

    const isNeeded = this.entries.size > 0 || this.doubleShiftListeners.size > 0

    if (isNeeded && !this.isListening) {
      document.addEventListener('keydown', this.handleKeyDown)
      this.isListening = true
    } else if (!isNeeded && this.isListening) {
      document.removeEventListener('keydown', this.handleKeyDown)
      this.isListening = false
      this.lastShiftPressAt = null
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (isComposing(event)) return

    const isCommand = hasCommandModifier(event)
    const isBareShift = event.key === 'Shift' && !isCommand

    // A double-Shift is two taps in a row: any other key, or a Shift held
    // down, breaks the sequence.
    if (!isBareShift || event.repeat) {
      this.lastShiftPressAt = null
    }

    // Bare keys typed in a field are text, never shortcuts.
    if (!isCommand && isEditableTarget(event)) return
    if (event.repeat) return

    const contextualShortcut = this.getActiveShortcut(
      toCombo({
        key: event.key,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
      })
    )
    if (contextualShortcut) {
      if (contextualShortcut.preventDefault !== false) {
        event.preventDefault()
      }
      contextualShortcut.onTrigger()
      return
    }

    if (isBareShift) {
      this.handleShiftPress()
    }
  }

  private getActiveShortcut(combo: string): KeyboardShortcut | undefined {
    const stack = this.comboStacks.get(combo)
    if (!stack || stack.length === 0) return undefined
    return this.entries.get(stack[stack.length - 1])
  }

  private handleShiftPress(): void {
    if (this.doubleShiftListeners.size === 0) return

    const now = this.now()
    const isSecondPress =
      this.lastShiftPressAt !== null &&
      now - this.lastShiftPressAt < DOUBLE_SHIFT_WINDOW_MS

    if (!isSecondPress) {
      this.lastShiftPressAt = now
      return
    }

    this.lastShiftPressAt = null
    this.doubleShiftListeners.forEach((listener) => listener())
  }

  private notifyListeners(): void {
    this.snapshot = null
    this.listeners.forEach((listener) => listener())
  }
}

export const keyboardShortcutsStore = new KeyboardShortcutsStore()
