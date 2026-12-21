import type { ListEntity, ListSpec } from '../../list/core/listSpec'
import { LIST_ENTITIES } from '../../list/core/listSpec'
import { readReturnedSpec } from '../assistantApi'
import { type Proposal, readProposal } from './proposals'

/**
 * The events of one assistant turn, as `POST /admin/assistant/turns` streams them (one JSON
 * object per `data:` line). Everything is read like input the front did not write: unknown
 * types and malformed fields are dropped, a spec is parsed strictly before it can be shown.
 */

export type StepStatus = 'running' | 'done' | 'error'

export interface TurnStep {
  readonly id: string
  readonly kind: 'think' | 'tool'
  readonly tool: string | null
  readonly status: StepStatus
  readonly label: string | null
  readonly count: number | null
}

/** What a handle such as `[[U1]]` in the answer points to. */
export interface TurnRef {
  readonly label: string
  readonly entity: ListEntity
  readonly id: string
}

export type TurnRefs = Readonly<Record<string, TurnRef>>

export interface TurnView {
  readonly entity: ListEntity
  readonly spec: ListSpec
  readonly title: string | null
  readonly count: number | null
}

export interface TurnBudget {
  readonly used: number
  readonly limit: number
  readonly resetsAt: string | null
}

export const TURN_OUTCOMES = [
  'answer',
  'view',
  'error',
  'interrupted',
  'limit',
  // Stopped right after staging a proposal: the card is the answer, no text follows.
  'proposal',
] as const
export type TurnOutcome = (typeof TURN_OUTCOMES)[number]

export type TurnEvent =
  | {
      readonly type: 'turn.start'
      readonly threadId: string
      readonly turnId: string | null
    }
  | { readonly type: 'step'; readonly step: TurnStep }
  | { readonly type: 'text.delta'; readonly text: string }
  | { readonly type: 'refs'; readonly refs: TurnRefs }
  | { readonly type: 'view'; readonly view: TurnView }
  | { readonly type: 'proposal'; readonly proposal: Proposal }
  | {
      readonly type: 'error'
      readonly code: string
      readonly retryable: boolean
    }
  | {
      readonly type: 'turn.done'
      readonly outcome: TurnOutcome
      readonly budget: TurnBudget | null
    }

const objectOf = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null

const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** `circle` is the code's word for a community: accepted, read as `community`. */
export const entityOf = (value: unknown): ListEntity | null => {
  if (value === 'circle') return 'community'
  return (LIST_ENTITIES as readonly unknown[]).includes(value)
    ? (value as ListEntity)
    : null
}

/** Handles are short words (`U1`, `B12`); anything else is not a handle. */
const HANDLE = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/

export function readRefs(raw: unknown): TurnRefs {
  const refs: Record<string, TurnRef> = {}
  for (const [handle, value] of Object.entries(objectOf(raw) ?? {})) {
    const ref = objectOf(value)
    const entity = entityOf(ref?.entity)
    const id = ref?.id
    const label = stringOrNull(ref?.label)
    if (!HANDLE.test(handle) || !entity || !label) continue
    if (typeof id !== 'string' && typeof id !== 'number') continue
    refs[handle] = { label, entity, id: String(id) }
  }
  return refs
}

export function readView(raw: Record<string, unknown>): TurnView | null {
  const entity = entityOf(raw.entity)
  if (!entity) return null
  const spec = readReturnedSpec(raw.spec, entity)
  if (!spec) return null
  return {
    entity,
    spec,
    title: stringOrNull(raw.title),
    count: numberOrNull(raw.count),
  }
}

function readBudget(raw: unknown): TurnBudget | null {
  const budget = objectOf(raw)
  const used = numberOrNull(budget?.used)
  const limit = numberOrNull(budget?.limit)
  if (used === null || limit === null) return null
  return { used, limit, resetsAt: stringOrNull(budget?.resetsAt) }
}

function readStep(raw: Record<string, unknown>): TurnStep | null {
  const id = stringOrNull(raw.id)
  if (!id) return null
  const status = (['running', 'done', 'error'] as const).find(
    (value) => value === raw.status
  )
  return {
    id,
    kind: raw.kind === 'think' ? 'think' : 'tool',
    tool: stringOrNull(raw.tool),
    status: status ?? 'running',
    label: stringOrNull(raw.label),
    count: numberOrNull(objectOf(raw.facts)?.count),
  }
}

/** One `data:` payload → one event, or null when it is not one the front knows. */
export function parseTurnEvent(data: string): TurnEvent | null {
  let raw: Record<string, unknown> | null
  try {
    raw = objectOf(JSON.parse(data))
  } catch {
    return null
  }
  if (!raw) return null

  switch (raw.type) {
    case 'turn.start': {
      const threadId = stringOrNull(raw.threadId)
      return threadId
        ? { type: 'turn.start', threadId, turnId: stringOrNull(raw.turnId) }
        : null
    }
    case 'step': {
      const step = readStep(raw)
      return step ? { type: 'step', step } : null
    }
    case 'text.delta':
      return typeof raw.text === 'string'
        ? { type: 'text.delta', text: raw.text }
        : null
    case 'refs':
      return { type: 'refs', refs: readRefs(raw.refs) }
    case 'view': {
      const view = readView(raw)
      return view ? { type: 'view', view } : null
    }
    case 'proposal': {
      const proposal = readProposal(raw.proposal)
      // A streamed proposal is always offered as a draft, whatever it claims.
      return proposal
        ? {
            type: 'proposal',
            proposal: {
              ...proposal,
              status: 'draft',
              result: null,
              report: null,
              notice: null,
            },
          }
        : null
    }
    case 'error':
      return {
        type: 'error',
        code: stringOrNull(raw.code) ?? 'unknown',
        retryable: raw.retryable === true,
      }
    case 'turn.done': {
      const outcome =
        TURN_OUTCOMES.find((value) => value === raw.outcome) ?? 'answer'
      return { type: 'turn.done', outcome, budget: readBudget(raw.budget) }
    }
    default:
      return null
  }
}
