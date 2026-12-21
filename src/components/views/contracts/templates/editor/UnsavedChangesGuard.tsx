import { useEffect, useRef } from 'react'

type Props = {
  dirty: boolean
  /** An in-app link was followed with unsaved edits: the caller confirms, then navigates. */
  onLeaveRequest?: (href: string) => void
}

/**
 * Asks before an unsaved draft is lost: the browser's own prompt when the tab closes or
 * reloads, and the caller's confirm for any in-app link (rail, breadcrumb, back link).
 * The browser's back button is not intercepted.
 */
export const UnsavedChangesGuard = ({ dirty, onLeaveRequest }: Props) => {
  const onLeaveRef = useRef(onLeaveRequest)
  onLeaveRef.current = onLeaveRequest

  useEffect(() => {
    if (!dirty) return
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    const click = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const anchor = (event.target as Element | null)?.closest?.('a[href]')
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === '_blank' ||
        anchor.hasAttribute('download')
      )
        return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      const href = `${url.pathname}${url.search}${url.hash}`
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return
      event.preventDefault()
      event.stopPropagation()
      onLeaveRef.current?.(href)
    }
    window.addEventListener('beforeunload', beforeUnload)
    // Capture phase: runs before the router's own link handler.
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      document.removeEventListener('click', click, true)
    }
  }, [dirty])

  return null
}
