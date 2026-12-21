import type { TFunction } from 'i18next'

import { isSameSpec, toCanonicalJson } from '../list/core/canonicalise'
import type { ListSpec } from '../list/core/listSpec'
import type { AssistantError } from './assistantApi'
import type { AssistantListContext } from './assistantPanelStore'

/** What « Annuler » needs: the list before the assistant's view, and that view's key. */
export interface AssistantUndo {
  readonly previous: ListSpec
  readonly appliedKey: string
}

/**
 * Shows a spec the assistant returned, through the list's URL codec. Returns what « Annuler »
 * needs, or null when there is nothing to undo (the list already shows that spec).
 */
export function applyAssistantView(
  context: AssistantListContext,
  spec: ListSpec
): AssistantUndo | null {
  if (isSameSpec(context.spec, spec)) return null
  const undo = {
    previous: context.spec,
    appliedKey: toCanonicalJson(spec),
  }
  context.applySpec(spec)
  return undo
}

/**
 * « Annuler »: while the list still shows the assistant's view, the history entry it pushed is
 * left (Back), so the previous URL comes back exactly; once the admin changed the list since,
 * the previous spec is applied again instead of stepping back over their change.
 */
export function undoAssistantView(
  context: AssistantListContext | null,
  undo: AssistantUndo,
  history: Pick<History, 'back'> = window.history
): void {
  if (context && toCanonicalJson(context.spec) === undo.appliedKey) {
    history.back()
    return
  }
  context?.applySpec(undo.previous)
}

const T = 'admin:assistant.errors'

/** A clear French sentence for each way a request can fail. */
export function assistantErrorMessage(
  error: AssistantError,
  t: TFunction
): string {
  switch (error.kind) {
    case 'invalid_text':
      return t(`${T}.invalidText`)
    case 'invalid_spec':
      return t(`${T}.invalidSpec`)
    case 'rate_limited':
      return error.retryAfter
        ? t(`${T}.rateLimited`, {
            minutes: Math.max(1, Math.ceil(error.retryAfter / 60)),
          })
        : t(`${T}.rateLimitedLater`)
    case 'unavailable':
      return t(`${T}.unavailable`)
    case 'provider':
      if (error.code === 'misconfigured') return t(`${T}.misconfigured`)
      if (['truncated', 'refused', 'invalid_model_output'].includes(error.code))
        return t(`${T}.noView`)
      return error.retryable ? t(`${T}.busy`) : t(`${T}.provider`)
    case 'invalid_answer':
      return t(`${T}.invalidAnswer`)
    case 'forbidden':
      return t(`${T}.forbidden`)
    case 'turn_running':
      return t(`${T}.turnRunning`)
    case 'timeout':
      return t(`${T}.timeout`)
    case 'network':
      return t(`${T}.network`)
  }
}
