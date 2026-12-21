import React, { useCallback, useLayoutEffect, useRef } from 'react'

import { caretAfterDigits } from './siret'

/**
 * A text input that holds digits but shows them formatted ("123 456 789 00012", "54 372"):
 * the caret stays after the same digit when the formatting moves things around.
 */
export const useDigitsInput = ({
  digits,
  onDigitsChange,
  normalize,
  format,
  externalRef,
}: {
  digits: string
  onDigitsChange: (digits: string) => void
  normalize: (raw: string) => string
  format: (digits: string) => string
  /** Another ref to the input, a form library's for instance (to focus it on error). */
  externalRef?: React.Ref<HTMLInputElement>
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pendingCaret = useRef<number | null>(null)
  const formatted = format(digits)

  useLayoutEffect(() => {
    const input = inputRef.current
    if (input === null || pendingCaret.current === null) return
    if (document.activeElement === input) {
      const position = caretAfterDigits(formatted, pendingCaret.current)
      input.setSelectionRange(position, position)
    }
    pendingCaret.current = null
  }, [formatted])

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value, selectionStart } = event.target
    const caret = selectionStart ?? value.length
    pendingCaret.current = normalize(value.slice(0, caret)).length
    onDigitsChange(normalize(value))
  }

  const ref = useCallback(
    (element: HTMLInputElement | null) => {
      inputRef.current = element
      if (typeof externalRef === 'function') externalRef(element)
      else if (externalRef) {
        ;(
          externalRef as React.MutableRefObject<HTMLInputElement | null>
        ).current = element
      }
    },
    [externalRef]
  )

  return { ref, value: formatted, onChange }
}
