import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { env } from '@/config/env'

import { useAdminSelectionStore } from '../../list/selection/selectionStore'
import type { AssistantAuth } from '../assistantApi'
import { useAssistantPageContextStore } from '../assistantPageContext'
import { useAssistantContextStore } from '../assistantPanelStore'
import { applyAssistantView, undoAssistantView } from '../assistantView'
import type { AssistantMessage } from './conversationReducer'
import { readThreadMessages } from './conversationReducer'
import { turnController, useConversationStore } from './conversationStore'
import type { TurnView } from './turnEvents'
import {
  buildTurnRequest,
  deleteThread,
  fetchThread,
  postTurn,
} from './turnsApi'

let sequence = 0
const nextId = () => `turn-${Date.now().toString(36)}-${++sequence}`

const findAnswer = (id: string): AssistantMessage | null => {
  const message = useConversationStore
    .getState()
    .conversation.messages.find((item) => item.id === id)
  return message?.role === 'assistant' ? message : null
}

/**
 * Shows a view on the list on screen when it is of the same entity; returns false otherwise
 * (the answer then offers a link to the other list).
 */
function applyToCurrentList(messageId: string, view: TurnView): boolean {
  const context = useAssistantContextStore.getState().context
  if (!context || context.spec.entity !== view.entity) return false
  const undo = applyAssistantView(context, view.spec)
  useConversationStore.getState().dispatch({
    type: 'viewState',
    messageId,
    viewState: { kind: 'applied', undo },
  })
  return true
}

export type SendResult = 'sent' | 'missing' | 'ignored'

/**
 * Runs the conversation of the panel: one turn at a time, streamed into the conversation
 * store. A view the answer proposes for the list on screen is applied at once (as the 3a
 * filter did) and can be undone; a view of another list is offered as a link.
 */
export function useAssistantConversation({
  fetchImpl,
}: { fetchImpl?: typeof fetch } = {}) {
  const { i18n } = useTranslation()
  const { token } = useAuth()
  const conversation = useConversationStore((store) => store.conversation)
  const dispatch = useConversationStore((store) => store.dispatch)

  const authOf = useCallback(
    (): AssistantAuth => ({
      apiUrl: env.API_URL ?? '',
      token,
      language: i18n.language,
    }),
    [token, i18n.language]
  )

  const send = useCallback(
    async (text: string): Promise<SendResult> => {
      const context = useAssistantContextStore.getState().context
      const store = useConversationStore.getState()
      if (text.trim() === '' || store.conversation.running) return 'ignored'

      const id = nextId()
      const answerId = `${id}-answer`
      const request = buildTurnRequest({
        list: context,
        selection: context
          ? useAdminSelectionStore.getState().byEntity[context.spec.entity]
          : null,
        text,
        language: i18n.language,
        threadId: store.conversation.threadId,
        route: typeof window === 'undefined' ? null : window.location.pathname,
        page: useAssistantPageContextStore.getState().page,
      })
      dispatch({ type: 'send', id, text: request.text })
      const controller = turnController.start()

      try {
        const result = await postTurn(request, authOf(), {
          fetchImpl,
          signal: controller.signal,
          onEvent: (event) => {
            if (controller.signal.aborted) return
            dispatch({ type: 'event', event })
            if (event.type === 'view') applyToCurrentList(answerId, event.view)
          },
        })
        if (result.kind === 'missing') {
          // No conversation on this back: forget the pending turn, the caller filters instead.
          dispatch({ type: 'reset' })
          useConversationStore.getState().setTurnsMissing(true)
          return 'missing'
        }
        if (result.kind === 'refused') {
          if (result.error.kind === 'unavailable')
            useAssistantContextStore.getState().setStatus({
              available: false,
              provider: null,
              reason: 'not_configured',
            })
          dispatch({ type: 'failed', error: result.error })
        } else {
          dispatch({ type: 'ended' })
        }
      } catch {
        // « Arrêter » already marked the answer as interrupted.
        if (!controller.signal.aborted)
          dispatch({ type: 'failed', error: { kind: 'network' } })
      } finally {
        turnController.release(controller)
      }
      return 'sent'
    },
    [authOf, dispatch, fetchImpl, i18n.language]
  )

  const stop = useCallback(() => {
    turnController.abort()
    dispatch({ type: 'stopped' })
  }, [dispatch])

  const newConversation = useCallback(() => {
    turnController.abort()
    dispatch({ type: 'reset' })
  }, [dispatch])

  const openThread = useCallback(
    async (threadId: string) => {
      turnController.abort()
      const body = await fetchThread(threadId, authOf(), fetchImpl)
      dispatch({ type: 'loaded', threadId, messages: readThreadMessages(body) })
    },
    [authOf, dispatch, fetchImpl]
  )

  const removeThread = useCallback(
    async (threadId: string) => {
      await deleteThread(threadId, authOf(), fetchImpl)
      if (useConversationStore.getState().conversation.threadId === threadId)
        newConversation()
    },
    [authOf, fetchImpl, newConversation]
  )

  const showView = useCallback((messageId: string) => {
    const view = findAnswer(messageId)?.view
    if (view) applyToCurrentList(messageId, view)
  }, [])

  const undoView = useCallback(
    (messageId: string) => {
      const state = findAnswer(messageId)?.viewState
      if (state?.kind !== 'applied' || !state.undo) return
      undoAssistantView(useAssistantContextStore.getState().context, state.undo)
      dispatch({ type: 'viewState', messageId, viewState: { kind: 'undone' } })
    },
    [dispatch]
  )

  return {
    conversation,
    send,
    stop,
    newConversation,
    openThread,
    removeThread,
    showView,
    undoView,
    authOf,
  }
}
