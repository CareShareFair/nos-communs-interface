import type { AssistantError } from '../assistantApi'
import type { AssistantUndo } from '../assistantView'
import {
  type Proposal,
  type ProposalPatch,
  readMessageProposals,
  upsertProposal,
} from './proposals'
import {
  readRefs,
  readView,
  type TurnBudget,
  type TurnEvent,
  type TurnOutcome,
  type TurnRefs,
  type TurnStep,
  type TurnView,
} from './turnEvents'

/**
 * The conversation shown in the assistant panel, as a pure reducer: what the admin sent, and
 * each answer as its events arrive. Only the last answer can be streaming.
 */

/** Where a proposed view stands: offered with a button, applied (undoable), undone. */
export type ViewState =
  | { readonly kind: 'offered' }
  | { readonly kind: 'applied'; readonly undo: AssistantUndo | null }
  | { readonly kind: 'undone' }

export interface UserMessage {
  readonly role: 'user'
  readonly id: string
  readonly text: string
}

export interface AssistantMessage {
  readonly role: 'assistant'
  readonly id: string
  readonly text: string
  readonly steps: readonly TurnStep[]
  readonly refs: TurnRefs
  readonly view: TurnView | null
  readonly viewState: ViewState
  readonly proposals: readonly Proposal[]
  readonly status: 'streaming' | 'done'
  readonly outcome: TurnOutcome | null
  readonly error: AssistantError | null
}

export type ConversationMessage = UserMessage | AssistantMessage

export interface ConversationState {
  readonly threadId: string | null
  readonly messages: readonly ConversationMessage[]
  readonly running: boolean
  readonly budget: TurnBudget | null
}

export const EMPTY_CONVERSATION: ConversationState = {
  threadId: null,
  messages: [],
  running: false,
  budget: null,
}

export type ConversationAction =
  | { readonly type: 'send'; readonly id: string; readonly text: string }
  | { readonly type: 'event'; readonly event: TurnEvent }
  /** Refused before streaming (403, 409, 422, 429, 503) or the connection failed. */
  | { readonly type: 'failed'; readonly error: AssistantError }
  /** The admin pressed « Arrêter ». */
  | { readonly type: 'stopped' }
  /** The stream closed: an answer still streaming was cut short. */
  | { readonly type: 'ended' }
  | {
      readonly type: 'viewState'
      readonly messageId: string
      readonly viewState: ViewState
    }
  /** A proposal's card changed: a click in flight, or the server's answer. */
  | {
      readonly type: 'proposal'
      readonly proposalId: string
      readonly patch: ProposalPatch
    }
  | { readonly type: 'reset' }
  | {
      readonly type: 'loaded'
      readonly threadId: string
      readonly messages: readonly ConversationMessage[]
    }

const emptyAnswer = (id: string): AssistantMessage => ({
  role: 'assistant',
  id,
  text: '',
  steps: [],
  refs: {},
  view: null,
  viewState: { kind: 'offered' },
  proposals: [],
  status: 'streaming',
  outcome: null,
  error: null,
})

/** Applies `change` to the answer being streamed, if any. */
function updateStreaming(
  state: ConversationState,
  change: (message: AssistantMessage) => AssistantMessage
): ConversationState {
  const last = state.messages[state.messages.length - 1]
  if (!last || last.role !== 'assistant' || last.status !== 'streaming')
    return state
  return { ...state, messages: [...state.messages.slice(0, -1), change(last)] }
}

const upsertStep = (steps: readonly TurnStep[], step: TurnStep) =>
  steps.some(({ id }) => id === step.id)
    ? steps.map((current) => (current.id === step.id ? step : current))
    : [...steps, step]

/** A step left running when the turn ends is not running any more. */
const settleSteps = (steps: readonly TurnStep[]) =>
  steps.map((step) =>
    step.status === 'running' ? { ...step, status: 'done' as const } : step
  )

const finish = (
  message: AssistantMessage,
  outcome: TurnOutcome,
  error: AssistantError | null = message.error
): AssistantMessage => ({
  ...message,
  status: 'done',
  outcome,
  error,
  steps: settleSteps(message.steps),
})

function onEvent(
  state: ConversationState,
  event: TurnEvent
): ConversationState {
  switch (event.type) {
    case 'turn.start':
      return { ...state, threadId: event.threadId }
    case 'step':
      return updateStreaming(state, (message) => ({
        ...message,
        steps: upsertStep(message.steps, event.step),
      }))
    case 'text.delta':
      return updateStreaming(state, (message) => ({
        ...message,
        text: message.text + event.text,
      }))
    case 'refs':
      return updateStreaming(state, (message) => ({
        ...message,
        refs: { ...message.refs, ...event.refs },
      }))
    case 'view':
      return updateStreaming(state, (message) => ({
        ...message,
        view: event.view,
        viewState: { kind: 'offered' },
      }))
    case 'proposal':
      return updateStreaming(state, (message) => ({
        ...message,
        proposals: upsertProposal(message.proposals, event.proposal),
      }))
    case 'error':
      return updateStreaming(state, (message) => ({
        ...message,
        error: {
          kind: 'provider',
          code: event.code,
          retryable: event.retryable,
        },
      }))
    case 'turn.done':
      return {
        ...updateStreaming(state, (message) => finish(message, event.outcome)),
        running: false,
        budget: event.budget ?? state.budget,
      }
  }
}

export function conversationReducer(
  state: ConversationState,
  action: ConversationAction
): ConversationState {
  switch (action.type) {
    case 'send':
      return {
        ...state,
        running: true,
        messages: [
          ...state.messages,
          { role: 'user', id: action.id, text: action.text },
          emptyAnswer(`${action.id}-answer`),
        ],
      }
    case 'event':
      return onEvent(state, action.event)
    case 'failed':
      return {
        ...updateStreaming(state, (message) =>
          finish(message, 'error', action.error)
        ),
        running: false,
      }
    case 'stopped':
    case 'ended': {
      const settled = updateStreaming(state, (message) =>
        finish(message, 'interrupted')
      )
      return settled === state && !state.running
        ? state
        : { ...settled, running: false }
    }
    case 'viewState':
      return {
        ...state,
        messages: state.messages.map((message) =>
          message.id === action.messageId && message.role === 'assistant'
            ? { ...message, viewState: action.viewState }
            : message
        ),
      }
    case 'proposal':
      return {
        ...state,
        messages: state.messages.map((message) =>
          message.role === 'assistant' &&
          message.proposals.some(({ id }) => id === action.proposalId)
            ? {
                ...message,
                proposals: message.proposals.map((proposal) =>
                  proposal.id === action.proposalId
                    ? { ...proposal, ...action.patch }
                    : proposal
                ),
              }
            : message
        ),
      }
    case 'reset':
      return EMPTY_CONVERSATION
    case 'loaded':
      return {
        ...EMPTY_CONVERSATION,
        threadId: action.threadId,
        messages: action.messages,
      }
  }
}

/**
 * The messages of `GET /admin/assistant/threads/{id}`. A past view is only offered again,
 * never applied by itself; a past proposal comes back with its final status.
 */
export function readThreadMessages(raw: unknown): ConversationMessage[] {
  const body =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const list = Array.isArray(body.messages) ? body.messages : []
  return list.flatMap((item, index): ConversationMessage[] => {
    const message =
      item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    const text = typeof message.text === 'string' ? message.text : ''
    const id = `history-${index}`
    if (message.role === 'user') return [{ role: 'user', id, text }]
    if (message.role !== 'assistant') return []
    const rawView =
      message.view && typeof message.view === 'object'
        ? readView(message.view as Record<string, unknown>)
        : null
    return [
      {
        ...emptyAnswer(id),
        text,
        refs: readRefs(message.refs),
        view: rawView,
        proposals: readMessageProposals(message),
        status: 'done',
        outcome: rawView ? 'view' : 'answer',
      },
    ]
  })
}
