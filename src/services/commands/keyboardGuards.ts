/**
 * Where a key press lands decides whether it may be a shortcut: a bare key typed in a field is
 * text, a key pressed in a dialog or a menu belongs to it, Enter on a button activates it.
 */

const EDITABLE_SELECTOR = [
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="searchbox"]',
].join(',')

/** Input types that take no text: a bare key there is not typing. */
const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
])

/** Surfaces whose keys are their own: arrows, letters and Escape drive them. */
const OVERLAY_SELECTOR = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[role="listbox"]',
].join(',')

/** Elements that Enter (or Space) already activates. */
const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="tab"]',
  '[role="switch"]',
].join(',')

const targetOf = (event: Pick<Event, 'target'> & Partial<Event>) =>
  event.composedPath?.()[0] ?? event.target

export const isEditableTarget = (
  event: Pick<Event, 'target'> & Partial<Event>
): boolean => {
  const target = targetOf(event)
  if (!(target instanceof Element)) return false
  if (target instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT_TYPES.has(target.type)
  }
  if (target instanceof HTMLElement && target.isContentEditable) return true
  return target.closest(EDITABLE_SELECTOR) !== null
}

export const isInsideOverlay = (
  event: Pick<Event, 'target'> & Partial<Event>
): boolean => {
  const target = targetOf(event)
  return target instanceof Element && target.closest(OVERLAY_SELECTOR) !== null
}

export const isInteractiveTarget = (
  event: Pick<Event, 'target'> & Partial<Event>
): boolean => {
  const target = targetOf(event)
  return (
    target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
  )
}

/**
 * Ctrl, Alt or Meta held: the key is a command, not text. AltGr reports
 * Ctrl+Alt on some platforms while it types a character, so it does not count.
 */
export const hasCommandModifier = (
  event: Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'metaKey'> &
    Partial<Pick<KeyboardEvent, 'getModifierState'>>
): boolean => {
  if (event.getModifierState?.('AltGraph')) return false
  return event.ctrlKey || event.altKey || event.metaKey
}

/** The keys of an IME composition belong to the input method. */
export const isComposing = (
  event: Pick<KeyboardEvent, 'isComposing' | 'keyCode'>
): boolean => event.isComposing || event.keyCode === 229
