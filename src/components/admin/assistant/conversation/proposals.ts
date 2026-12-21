import { refHref } from './answerSegments'
import {
  type PlanReport,
  type PlanStep,
  readPlanReport,
  readPlanSteps,
} from './plan'
import {
  type LabelledValue,
  objectOf,
  readFields,
  stringsOf,
  textOf,
} from './readValues'

/**
 * Write proposals of the assistant: the assistant proposes a plan, the admin validates it by
 * clicking; nothing is written before. Read like any input the front did not write: an unknown
 * kind or a proposal without an id is dropped, text is only ever shown as text.
 */

/**
 * `plan` is the only kind the server applies; `create_material` and `create_booking` come from
 * older threads and are shown read-only.
 */
export const PROPOSAL_KINDS = [
  'plan',
  'create_material',
  'create_booking',
] as const
export type ProposalKind = (typeof PROPOSAL_KINDS)[number]

/** Where a proposal stands. `refused` is the front's word for a 422 on a former kind. */
export const PROPOSAL_STATUSES = [
  'draft',
  'applied',
  'partial',
  'discarded',
  'stale',
  'failed',
  'refused',
] as const
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number]

export type ProposalEntity = 'material' | 'booking'

/** What a proposal of a former kind created. */
export interface ProposalResult {
  readonly entity: ProposalEntity
  readonly id: string
  readonly label: string | null
}

export type ProposalField = LabelledValue

/** Why the card shows a message: the server's text, or a failure the front knows. */
export type ProposalNotice =
  | { readonly kind: 'server'; readonly text: string }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'network' }
  | { readonly kind: 'error' }

export interface Proposal {
  readonly id: string
  readonly kind: ProposalKind
  readonly title: string
  readonly summary: string | null
  readonly fields: readonly ProposalField[]
  readonly warnings: readonly string[]
  readonly blocking: readonly string[]
  readonly status: ProposalStatus
  /** A former kind's record, once created. */
  readonly result: ProposalResult | null
  /** A plan's steps (empty for a former kind). */
  readonly steps: readonly PlanStep[]
  /** A plan's last report, merged over the previous applications. */
  readonly report: PlanReport | null
  /** A click is being handled: no second click is sent. */
  readonly pending: 'apply' | 'discard' | null
  readonly notice: ProposalNotice | null
}

export type ProposalPatch = Partial<
  Pick<Proposal, 'status' | 'result' | 'report' | 'pending' | 'notice'>
>

export function readProposalResult(raw: unknown): ProposalResult | null {
  const result = objectOf(raw)
  const entity = result?.entity
  const id = textOf(result?.id)
  if ((entity !== 'material' && entity !== 'booking') || !id) return null
  return { entity, id, label: textOf(result?.label) }
}

/** A proposal from the stream (always a draft) or from a saved thread (with its status). */
export function readProposal(raw: unknown): Proposal | null {
  const proposal = objectOf(raw)
  const id = textOf(proposal?.id)
  const kind = PROPOSAL_KINDS.find((value) => value === proposal?.kind)
  if (!proposal || !id || !kind) return null
  const status =
    PROPOSAL_STATUSES.find((value) => value === proposal.status) ?? 'draft'
  const message = textOf(proposal.message)
  const isPlan = kind === 'plan'
  return {
    id,
    kind,
    title: textOf(proposal.title) ?? '',
    summary: textOf(proposal.summary),
    fields: readFields(proposal.fields),
    warnings: stringsOf(proposal.warnings),
    blocking: stringsOf(proposal.blocking),
    status,
    result: isPlan ? null : readProposalResult(proposal.result),
    steps: isPlan ? readPlanSteps(proposal.steps) : [],
    report: isPlan ? readPlanReport(proposal.result) : null,
    pending: null,
    notice:
      message && status !== 'draft' ? { kind: 'server', text: message } : null,
  }
}

/** The proposals of a saved message: a `proposals` list, or a single `proposal`. */
export function readMessageProposals(
  message: Record<string, unknown>
): Proposal[] {
  const list = Array.isArray(message.proposals)
    ? message.proposals
    : message.proposal
      ? [message.proposal]
      : []
  return list.flatMap((item) => {
    const proposal = readProposal(item)
    return proposal ? [proposal] : []
  })
}

export const upsertProposal = (
  proposals: readonly Proposal[],
  proposal: Proposal
): readonly Proposal[] =>
  proposals.some(({ id }) => id === proposal.id)
    ? proposals.map((current) =>
        current.id === proposal.id ? proposal : current
      )
    : [...proposals, proposal]

/** A plan the server still applies: a draft, or one applied in part or that failed. */
export const isOpenPlan = (proposal: Proposal): boolean =>
  proposal.kind === 'plan' &&
  (proposal.status === 'draft' ||
    proposal.status === 'partial' ||
    proposal.status === 'failed')

/** Apply is offered only on an open plan with no click in flight. */
export const canApply = (proposal: Proposal): boolean =>
  isOpenPlan(proposal) && proposal.pending === null

/** The link to what a former kind created: the list with `?peek=<id>`. */
export const proposalResultHref = (result: ProposalResult): string =>
  refHref(result.entity, result.id)
