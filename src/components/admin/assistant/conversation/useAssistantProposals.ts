import { getApolloContext } from '@apollo/client/react'
import { useCallback, useContext } from 'react'

import type { AssistantAuth } from '../assistantApi'
import { useConversationStore } from './conversationStore'
import { type PlanReport, refetchAfterReport } from './plan'
import {
  canApply,
  isOpenPlan,
  type Proposal,
  type ProposalPatch,
} from './proposals'
import { applyProposal, discardProposal, patchOfApply } from './proposalsApi'

export interface ProposalFlowDeps {
  readonly find: (id: string) => Proposal | null
  readonly patch: (id: string, patch: ProposalPatch) => void
}

/**
 * Applies the ticked steps of a plan once: the card is marked as applying before the request
 * leaves, and a second click (or a plan the server no longer applies, or no step ticked) sends
 * nothing. A request that did not go out leaves the card as it was, with a message, so that the
 * admin can try again: steps applied by a request that did go through come back `earlier`.
 */
export async function runApply(
  id: string,
  steps: readonly string[],
  deps: ProposalFlowDeps & {
    readonly apply: (
      id: string,
      steps: readonly string[]
    ) => ReturnType<typeof applyProposal>
    readonly onApplied: (report: PlanReport) => void
  }
): Promise<void> {
  const proposal = deps.find(id)
  if (!proposal || !canApply(proposal) || steps.length === 0) return
  deps.patch(id, { pending: 'apply', notice: null })
  try {
    const outcome = await deps.apply(id, steps)
    deps.patch(id, patchOfApply(outcome, proposal.report))
    if (
      outcome.kind !== 'forbidden' &&
      outcome.kind !== 'error' &&
      outcome.report
    )
      deps.onApplied(outcome.report)
  } catch {
    deps.patch(id, { pending: null, notice: { kind: 'network' } })
  }
}

/** Discards an open plan once; what earlier steps created stays, nothing is refreshed. */
export async function runDiscard(
  id: string,
  deps: ProposalFlowDeps & {
    readonly discard: (id: string) => Promise<void>
  }
): Promise<void> {
  const proposal = deps.find(id)
  if (!proposal || !isOpenPlan(proposal) || proposal.pending !== null) return
  deps.patch(id, { pending: 'discard', notice: null })
  try {
    await deps.discard(id)
    deps.patch(id, { status: 'discarded', pending: null })
  } catch {
    deps.patch(id, { pending: null, notice: { kind: 'network' } })
  }
}

const findProposal = (id: string): Proposal | null => {
  for (const message of useConversationStore.getState().conversation.messages) {
    if (message.role !== 'assistant') continue
    const proposal = message.proposals.find((item) => item.id === id)
    if (proposal) return proposal
  }
  return null
}

const patchProposal = (proposalId: string, patch: ProposalPatch) =>
  useConversationStore
    .getState()
    .dispatch({ type: 'proposal', proposalId, patch })

/**
 * The buttons of a proposal card, wired to the API and to the admin lists' Apollo queries (the
 * refresh is skipped where no Apollo client is provided).
 */
export function useAssistantProposals(
  authOf: () => AssistantAuth,
  { fetchImpl }: { fetchImpl?: typeof fetch } = {}
) {
  const client = useContext(getApolloContext()).client

  const apply = useCallback(
    (id: string, steps: readonly string[]) =>
      runApply(id, steps, {
        find: findProposal,
        patch: patchProposal,
        apply: (proposalId, stepIds) =>
          applyProposal(proposalId, authOf(), stepIds, fetchImpl),
        onApplied: (report) => {
          const include = refetchAfterReport(report)
          if (include.length > 0) void client?.refetchQueries({ include })
        },
      }),
    [authOf, client, fetchImpl]
  )

  const discard = useCallback(
    (id: string) =>
      runDiscard(id, {
        find: findProposal,
        patch: patchProposal,
        discard: (proposalId) =>
          discardProposal(proposalId, authOf(), fetchImpl),
      }),
    [authOf, fetchImpl]
  )

  return { apply, discard }
}
