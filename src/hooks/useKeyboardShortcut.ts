import { useEffect, useRef } from 'react'

import { keyboardShortcutsStore } from '@/services/KeyboardShortcutsStore'

interface UseKeyboardShortcutOptions {
  key: string
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  onTrigger: () => void
  preventDefault?: boolean
  label: string
  description?: string
}

export const useKeyboardShortcut = ({
  key,
  ctrlKey = false,
  shiftKey = false,
  altKey = false,
  metaKey = false,
  onTrigger,
  preventDefault = true,
  label,
  description,
}: UseKeyboardShortcutOptions) => {
  // Callers pass an inline `onTrigger`: keeping the latest one in a ref
  // avoids a new registration at every render.
  const onTriggerRef = useRef(onTrigger)
  useEffect(() => {
    onTriggerRef.current = onTrigger
  }, [onTrigger])

  useEffect(() => {
    const shortcutId = keyboardShortcutsStore.registerShortcut({
      key,
      ctrlKey,
      shiftKey,
      altKey,
      metaKey,
      onTrigger: () => onTriggerRef.current(),
      preventDefault,
      label,
      description,
    })

    return () => {
      keyboardShortcutsStore.unregisterShortcut(shortcutId)
    }
  }, [
    key,
    ctrlKey,
    shiftKey,
    altKey,
    metaKey,
    preventDefault,
    label,
    description,
  ])
}
