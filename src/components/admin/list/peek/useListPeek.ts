import { useCallback, useRef } from 'react'

/** The attribute a row's main button carries, so focus finds it again after a re-render. */
export const PEEK_TRIGGER_ATTRIBUTE = 'data-peek-trigger'

const triggerOf = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(
    `[${PEEK_TRIGGER_ATTRIBUTE}="${CSS.escape(id)}"]`
  )

/**
 * The side preview of a list (URL `peek=<id>`): opening it moves focus to its title, closing
 * it hands focus back to the row's button that opened it — or, when that element is gone (the
 * page re-rendered), to the button of the same row.
 *
 * Focus moves only when the viewer opened the preview: a link that arrives with `peek` shows
 * it without taking the focus from where the page puts it.
 */
export function useListPeek(
  peekId: string | null,
  setPeek: (peek: string | null) => void
) {
  const triggerRef = useRef<HTMLElement | null>(null)
  const lastIdRef = useRef<string | null>(peekId)
  const focusTitle = useRef(false)

  const open = useCallback(
    (id: string, trigger?: HTMLElement | null) => {
      triggerRef.current = trigger ?? null
      lastIdRef.current = id
      focusTitle.current = true
      setPeek(id)
    },
    [setPeek]
  )

  /** Where focus goes once the preview is closed. */
  const finalFocusEl = useCallback((): HTMLElement | null => {
    if (triggerRef.current?.isConnected) return triggerRef.current
    const id = lastIdRef.current ?? peekId
    return id ? triggerOf(id) : null
  }, [peekId])

  const close = useCallback(() => {
    const target = finalFocusEl()
    focusTitle.current = false
    setPeek(null)
    // Once the preview has left the DOM: focus inside it would be lost with it.
    setTimeout(
      () => (target?.isConnected ? target : finalFocusEl())?.focus(),
      0
    )
  }, [finalFocusEl, setPeek])

  /** The preview's title: focused when it mounts after an `open`. */
  const titleRef = useCallback((node: HTMLElement | null) => {
    if (node && focusTitle.current) {
      focusTitle.current = false
      node.focus()
    }
  }, [])

  return { peekId, open, close, titleRef, finalFocusEl }
}

export type ListPeek = ReturnType<typeof useListPeek>
