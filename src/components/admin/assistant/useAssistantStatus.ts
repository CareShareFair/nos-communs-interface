import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { env } from '@/config/env'

import { fetchAssistantStatus } from './assistantApi'
import { useAssistantContextStore } from './assistantPanelStore'

/**
 * Reads `GET /admin/assistant/status` once per session token, installed by the panel host.
 * Until it answers, the status is `null`: the entry points stay hidden rather than flicker.
 */
export function useLoadAssistantStatus(): void {
  const { token } = useAuth()
  const { i18n } = useTranslation()
  const setStatus = useAssistantContextStore((state) => state.setStatus)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    void fetchAssistantStatus({
      apiUrl: env.API_URL ?? '',
      token,
      language: i18n.language,
    }).then((status) => {
      if (!cancelled) setStatus(status)
    })
    return () => {
      cancelled = true
    }
    // The language does not change the status; re-reading on a switch would be noise.
  }, [token, setStatus])
}

/** True when the assistant can be offered on the list on screen. */
export function useAssistantOffered(): boolean {
  return useAssistantContextStore(
    (state) => state.status?.available === true && state.context !== null
  )
}

/** True when the assistant is configured: it can be opened from any admin page. */
export function useAssistantAvailable(): boolean {
  return useAssistantContextStore((state) => state.status?.available === true)
}
