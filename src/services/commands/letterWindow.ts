/** After a double-Shift, a navigation letter is accepted for this long. */
export const LETTER_WINDOW_MS = 3000

const MODIFIER_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'AltGraph',
  'Meta',
  'OS',
  'CapsLock',
])

export type LetterDecision =
  /** No window open: the key is none of its business. */
  | { kind: 'inactive' }
  /** A modifier alone: the window stays open, the key goes on. */
  | { kind: 'keep' }
  /** A navigation letter: swallow the key and go. The window is closed. */
  | { kind: 'navigate'; letter: string }
  /** Any other key ends the window and goes on to the palette (typed, Tab, ↓, Escape). */
  | { kind: 'end' }

type LetterKey = Pick<
  KeyboardEvent,
  'key' | 'shiftKey' | 'ctrlKey' | 'altKey' | 'metaKey'
>

/**
 * The 3-second window opened by a double-Shift, during which a bare letter navigates
 * (`m`, `g`, `u`, `c`, `h`, `r`) instead of being typed. Plain object with an injected clock:
 * the palette keeps one in a ref and reads it from a capture listener, so a letter typed right
 * after the double-Shift never depends on a React render.
 */
export class LetterWindow {
  private openedAt: number | null = null

  constructor(
    private readonly options: {
      letters: () => ReadonlySet<string>
      now?: () => number
      durationMs?: number
    }
  ) {}

  private now(): number {
    return this.options.now?.() ?? Date.now()
  }

  open(): void {
    this.openedAt = this.now()
  }

  close(): void {
    this.openedAt = null
  }

  isActive(): boolean {
    if (this.openedAt === null) return false
    const duration = this.options.durationMs ?? LETTER_WINDOW_MS
    if (this.now() - this.openedAt < duration) return true
    this.openedAt = null
    return false
  }

  decide(event: LetterKey): LetterDecision {
    if (!this.isActive()) return { kind: 'inactive' }
    if (MODIFIER_KEYS.has(event.key)) return { kind: 'keep' }

    const bare =
      !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey
    // Caps Lock types `M` without Shift: still the letter m.
    const letter = event.key.length === 1 ? event.key.toLowerCase() : ''
    this.close()
    if (bare && letter && this.options.letters().has(letter)) {
      return { kind: 'navigate', letter }
    }
    return { kind: 'end' }
  }
}
