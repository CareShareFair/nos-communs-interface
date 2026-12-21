import type { AssistantAuth } from '../assistantApi'
import { mergeReports, type PlanReport, readPlanReport } from './plan'
import type { ProposalPatch } from './proposals'
import { headersOf } from './turnsApi'

/**
 * The two calls of a plan proposal. Pure: the caller hands over `fetch`, the API URL and the
 * token. Nothing is sent but the proposal's id and the ids of the steps ticked: the server
 * applies what it staged.
 */

export type ApplyOutcome =
  | { readonly kind: 'applied'; readonly report: PlanReport | null }
  | {
      readonly kind: 'conflict'
      readonly code: 'stale' | 'already_applied' | 'discarded' | 'in_progress'
      readonly message: string | null
      readonly report: PlanReport | null
    }
  | {
      readonly kind: 'refused'
      readonly message: string | null
      readonly report: PlanReport | null
    }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'error'; readonly message: string | null }

const CONFLICT_CODES = ['already_applied', 'discarded', 'in_progress'] as const

const proposalUrl = (auth: AssistantAuth, id: string, action: string) =>
  `${auth.apiUrl}/admin/assistant/proposals/${encodeURIComponent(id)}/${action}`

const bodyOf = async (response: Response): Promise<Record<string, unknown>> => {
  const body: unknown = await response.json().catch(() => null)
  return body && typeof body === 'object' && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {}
}

const messageOf = (body: Record<string, unknown>): string | null =>
  typeof body.message === 'string' && body.message.trim() !== ''
    ? body.message
    : null

/**
 * `POST /admin/assistant/proposals/{id}/apply`, with `{steps}` when steps are given (null: every
 * step nothing blocks). The report sits at the top level of the body, also on a 409 or a 422.
 * Rejects only when the request did not go out.
 */
export async function applyProposal(
  id: string,
  auth: AssistantAuth,
  steps: readonly string[] | null = null,
  fetchImpl: typeof fetch = fetch
): Promise<ApplyOutcome> {
  const response = await fetchImpl(proposalUrl(auth, id, 'apply'), {
    method: 'POST',
    headers: headersOf(auth, 'application/json'),
    ...(steps ? { body: JSON.stringify({ steps }) } : {}),
  })
  const body = await bodyOf(response)
  const report = readPlanReport(body)
  if (response.ok) return { kind: 'applied', report }
  if (response.status === 401 || response.status === 403)
    return { kind: 'forbidden' }
  if (response.status === 409) {
    const code = CONFLICT_CODES.find((value) => value === body.code) ?? 'stale'
    return { kind: 'conflict', code, message: messageOf(body), report }
  }
  if (response.status === 422)
    return { kind: 'refused', message: messageOf(body), report }
  return { kind: 'error', message: messageOf(body) }
}

/** `POST /admin/assistant/proposals/{id}/discard` (204). */
export async function discardProposal(
  id: string,
  auth: AssistantAuth,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const response = await fetchImpl(proposalUrl(auth, id, 'discard'), {
    method: 'POST',
    headers: headersOf(auth, 'application/json'),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
}

const serverNotice = (message: string | null) =>
  message ? ({ kind: 'server', text: message } as const) : null

/** What the card becomes after an apply, its new report merged over the previous one. */
export function patchOfApply(
  outcome: ApplyOutcome,
  previous: PlanReport | null = null
): ProposalPatch {
  const withReport = (report: PlanReport | null) =>
    report ? { report: mergeReports(previous, report) } : {}
  switch (outcome.kind) {
    case 'applied':
      return {
        status: outcome.report?.status === 'partial' ? 'partial' : 'applied',
        ...withReport(outcome.report),
        pending: null,
        notice: null,
      }
    case 'conflict':
      if (outcome.code === 'in_progress')
        return { pending: null, notice: serverNotice(outcome.message) }
      return {
        status:
          outcome.code === 'already_applied'
            ? 'applied'
            : outcome.code === 'discarded'
              ? 'discarded'
              : 'stale',
        ...withReport(outcome.report),
        pending: null,
        notice: serverNotice(outcome.message),
      }
    case 'refused':
      // A plan refused with its report may be applied again; a former kind may not.
      return {
        status: outcome.report ? 'failed' : 'refused',
        ...withReport(outcome.report),
        pending: null,
        notice: serverNotice(outcome.message),
      }
    case 'forbidden':
      return { pending: null, notice: { kind: 'forbidden' } }
    case 'error':
      return {
        pending: null,
        notice: serverNotice(outcome.message) ?? { kind: 'error' },
      }
  }
}
