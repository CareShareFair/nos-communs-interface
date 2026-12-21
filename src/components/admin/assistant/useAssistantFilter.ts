import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { env } from '@/config/env'

import {
  type AssistantError,
  buildFilterRequest,
  postAssistantFilter,
} from './assistantApi'
import { useAssistantContextStore } from './assistantPanelStore'
import {
  applyAssistantView,
  type AssistantUndo,
  undoAssistantView,
} from './assistantView'

/** After this long, the loading step moves from reading the list to preparing the view. */
export const ASSISTANT_STEP_MS = 1200

export type AssistantPhase =
  | { readonly kind: 'idle' }
  | { readonly kind: 'loading'; readonly step: 0 | 1 }
  | {
      readonly kind: 'view'
      readonly title: string | null
      readonly count: number | null
      readonly explanation: string | null
      readonly undo: AssistantUndo | null
    }
  | { readonly kind: 'undone' }
  | { readonly kind: 'text'; readonly explanation: string }
  | { readonly kind: 'error'; readonly error: AssistantError }

/**
 * One sentence → one view of the list on screen. The request carries the displayed spec and the
 * text only; the spec that comes back is checked, then shown through the list's URL codec, and
 * « Annuler » brings the previous list back.
 */
export function useAssistantFilter({
  fetchImpl,
}: { fetchImpl?: typeof fetch } = {}) {
  const { i18n } = useTranslation()
  const { token } = useAuth()
  const [phase, setPhase] = useState<AssistantPhase>({ kind: 'idle' })
  const abortRef = useRef<AbortController | null>(null)
  const stepTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const stopTimer = () => {
    if (stepTimer.current !== null) clearTimeout(stepTimer.current)
    stepTimer.current = null
  }

  useEffect(
    () => () => {
      abortRef.current?.abort()
      stopTimer()
    },
    []
  )

  const send = useCallback(
    async (text: string) => {
      const context = useAssistantContextStore.getState().context
      if (!context || text.trim() === '') return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setPhase({ kind: 'loading', step: 0 })
      stopTimer()
      stepTimer.current = setTimeout(
        () => setPhase({ kind: 'loading', step: 1 }),
        ASSISTANT_STEP_MS
      )

      let outcome
      try {
        outcome = await postAssistantFilter(
          buildFilterRequest(context.spec, text, i18n.language),
          { apiUrl: env.API_URL ?? '', token, language: i18n.language },
          { fetchImpl, signal: controller.signal }
        )
      } catch {
        // Cancelled by a newer request or by unmounting: that one owns the panel now.
        return
      } finally {
        if (abortRef.current === controller) stopTimer()
      }
      if (controller.signal.aborted) return
      abortRef.current = null

      if (outcome.kind === 'error') {
        if (outcome.error.kind === 'unavailable') {
          useAssistantContextStore.getState().setStatus({
            available: false,
            provider: null,
            reason: 'not_configured',
          })
        }
        setPhase({ kind: 'error', error: outcome.error })
        return
      }
      if (outcome.kind === 'text') {
        setPhase({ kind: 'text', explanation: outcome.explanation })
        return
      }
      // The list may have changed while the model was thinking: apply to the current one.
      const current = useAssistantContextStore.getState().context ?? context
      const undo = applyAssistantView(current, outcome.spec)
      setPhase({
        kind: 'view',
        title: outcome.title,
        count: outcome.count,
        explanation: outcome.explanation,
        undo,
      })
    },
    [fetchImpl, i18n.language, token]
  )

  const undo = useCallback(() => {
    if (phase.kind !== 'view' || !phase.undo) return
    undoAssistantView(useAssistantContextStore.getState().context, phase.undo)
    setPhase({ kind: 'undone' })
  }, [phase])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    stopTimer()
    setPhase({ kind: 'idle' })
  }, [])

  return { phase, send, undo, reset }
}
