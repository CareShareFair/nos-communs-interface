import { PEEK_TRIGGER_ATTRIBUTE } from '../peek/useListPeek'

/**
 * The rows of a list, as the keyboard sees them: each row's main button (its name, which opens
 * the preview) carries `data-peek-trigger="<id>"`. j/k and ↓/↑ move focus from one to the next;
 * the row « under the cursor » is the one holding focus, or else the last one moved to.
 */

export const rowTriggers = (container: ParentNode | null): HTMLElement[] =>
  container
    ? [
        ...container.querySelectorAll<HTMLElement>(
          `[${PEEK_TRIGGER_ATTRIBUTE}]`
        ),
      ]
    : []

export const rowIdOf = (trigger: HTMLElement): string =>
  trigger.getAttribute(PEEK_TRIGGER_ATTRIBUTE) ?? ''

/** The index of the row holding `active` (its button or any cell), else of `fallbackId`. */
export function currentRowIndex(
  triggers: readonly HTMLElement[],
  active: Element | null,
  fallbackId: string | null
): number {
  if (active) {
    const index = triggers.findIndex((trigger) => {
      const row = trigger.closest('tr') ?? trigger
      return row === active || row.contains(active)
    })
    if (index >= 0) return index
  }
  if (fallbackId === null) return -1
  return triggers.findIndex((trigger) => rowIdOf(trigger) === fallbackId)
}

/**
 * Focuses the next (`delta` 1) or previous (-1) row's button and returns its id. From no row,
 * either direction starts at the first one; the ends do not wrap.
 */
export function moveRowFocus(
  container: ParentNode | null,
  delta: 1 | -1,
  fallbackId: string | null,
  active: Element | null = document.activeElement
): string | null {
  const triggers = rowTriggers(container)
  if (triggers.length === 0) return null
  const current = currentRowIndex(triggers, active, fallbackId)
  const next =
    current < 0
      ? 0
      : Math.min(Math.max(current + delta, 0), triggers.length - 1)
  const trigger = triggers[next]
  trigger.focus()
  trigger.scrollIntoView?.({ block: 'nearest' })
  return rowIdOf(trigger)
}

/** The ids from `anchorId` to `currentId`, both included, in page order. */
export function rangeIds(
  ids: readonly string[],
  anchorId: string | null,
  currentId: string
): string[] {
  const end = ids.indexOf(currentId)
  if (end < 0) return []
  const start = anchorId === null ? -1 : ids.indexOf(anchorId)
  if (start < 0) return [currentId]
  const [from, to] = start <= end ? [start, end] : [end, start]
  return ids.slice(from, to + 1)
}
