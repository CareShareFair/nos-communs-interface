import { useCallback, useRef } from 'react'

interface UseLongPressOptions {
  onLongPress: () => void
  onRegularClick?: () => void
  delay?: number // en millisecondes
}

export const useLongPress = ({
  onLongPress,
  onRegularClick,
  delay = 200,
}: UseLongPressOptions) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const isLongPressRef = useRef(false)
  const longPressTriggeredRef = useRef(false)

  const start = useCallback(() => {
    isLongPressRef.current = false
    longPressTriggeredRef.current = false
    timeoutRef.current = setTimeout(() => {
      isLongPressRef.current = true
      longPressTriggeredRef.current = true
      onLongPress()
    }, delay)
  }, [onLongPress, delay])

  const clear = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }, [])

  const end = useCallback(() => {
    clear()
    if (!longPressTriggeredRef.current && onRegularClick) {
      onRegularClick()
    }
    setTimeout(() => {
      longPressTriggeredRef.current = false
    }, 100)
  }, [clear, onRegularClick])

  return {
    onMouseDown: start,
    onMouseUp: end,
    onMouseLeave: clear,
    onTouchStart: start,
    onTouchEnd: end,
    onTouchCancel: clear,
  }
}
