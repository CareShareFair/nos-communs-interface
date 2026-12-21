import { INTERACTIVE_SELECTORS, KEYBOARD_SHORTCUTS } from '../config'
import type { IKeyboardManager } from '../types'

export class KeyboardManager implements IKeyboardManager {
  /**
   * Check if the keyboard event should be handled by the table
   */
  shouldHandleKeyEvent(event: KeyboardEvent): boolean {
    // Don't handle if user is typing in an input field
    const target = event.target as HTMLElement
    if (target.closest(INTERACTIVE_SELECTORS)) {
      return false
    }

    // Only handle specific keys
    return (
      this.isNavigationKey(event.key) ||
      this.isSelectionKey(event.key) ||
      this.isModifierKey(event.key)
    )
  }

  /**
   * Get the next focus index for arrow key navigation
   */

  getNextFocusIndex(
    currentIndex: number | null,
    direction: 'up' | 'down',
    maxIndex: number
  ): number {
    if (maxIndex < 0) return -1

    if (currentIndex === null) {
      // No focused row, start at the beginning or end
      return direction === 'down' ? 0 : maxIndex
    }

    if (direction === 'down') {
      // Move focus down
      return Math.min(currentIndex + 1, maxIndex)
    }
    // Move focus up
    return Math.max(currentIndex - 1, 0)
  }

  /**
   * Check if key is for selection operations
   */

  isSelectionKey(key: string): boolean {
    return (
      key === KEYBOARD_SHORTCUTS.SPACE ||
      key === KEYBOARD_SHORTCUTS.ESCAPE ||
      key === KEYBOARD_SHORTCUTS.SELECT_ALL
    )
  }

  /**
   * Check if key is for navigation
   */

  isNavigationKey(key: string): boolean {
    return (
      key === KEYBOARD_SHORTCUTS.ARROW_UP ||
      key === KEYBOARD_SHORTCUTS.ARROW_DOWN
    )
  }

  /**
   * Check if key is a modifier key
   */

  isModifierKey(key: string): boolean {
    return key === KEYBOARD_SHORTCUTS.SHIFT
  }

  /**
   * Check if it's a select all command (Ctrl+A or Cmd+A)
   */

  isSelectAllCommand(event: KeyboardEvent): boolean {
    return (
      (event.ctrlKey || event.metaKey) &&
      event.key === KEYBOARD_SHORTCUTS.SELECT_ALL
    )
  }

  /**
   * Check if shift is being held during navigation
   */

  isMultiSelectMode(event: KeyboardEvent): boolean {
    return event.shiftKey
  }

  /**
   * Get keyboard event type for handling
   */
  getEventType(event: KeyboardEvent): {
    type: 'navigation' | 'selection' | 'modifier' | 'ignore'
    subType?: string
    isMultiSelect: boolean
  } {
    if (!this.shouldHandleKeyEvent(event)) {
      return { type: 'ignore', isMultiSelect: false }
    }

    if (this.isSelectAllCommand(event)) {
      return {
        type: 'selection',
        subType: 'selectAll',
        isMultiSelect: false,
      }
    }

    if (this.isNavigationKey(event.key)) {
      return {
        type: 'navigation',
        subType: event.key === KEYBOARD_SHORTCUTS.ARROW_UP ? 'up' : 'down',
        isMultiSelect: this.isMultiSelectMode(event),
      }
    }

    if (this.isSelectionKey(event.key)) {
      return {
        type: 'selection',
        subType: event.key,
        isMultiSelect: this.isMultiSelectMode(event),
      }
    }

    if (this.isModifierKey(event.key)) {
      return {
        type: 'modifier',
        subType: event.key,
        isMultiSelect: false,
      }
    }

    return { type: 'ignore', isMultiSelect: false }
  }

  /**
   * Prevent default behavior for handled events
   */
  preventDefaultIfHandled(event: KeyboardEvent): void {
    const eventType = this.getEventType(event)
    if (eventType.type !== 'ignore') {
      event.preventDefault()
    }
  }

  /**
   * Check if event should stop text selection
   */
  shouldPreventTextSelection(event: KeyboardEvent): boolean {
    return event.shiftKey && this.isNavigationKey(event.key)
  }

  /**
   * Get accessibility attributes for keyboard navigation
   */

  getAriaAttributes(
    rowIndex: number,
    isFocused: boolean,
    isSelected: boolean,
    totalRows: number
  ): Record<string, string | number | boolean> {
    return {
      'aria-rowindex': rowIndex + 1,
      'aria-selected': isSelected,
      tabIndex: isFocused ? 0 : -1,
      role: 'row',
      'aria-setsize': totalRows,
      'aria-posinset': rowIndex + 1,
    }
  }
}
