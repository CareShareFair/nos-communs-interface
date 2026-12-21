import {
  BookingContractTemplateSource,
  BookingDocumentMode,
  CirclePermissionType,
} from '@/graphql/api/generated'

import { toMandatoryMode } from './BookingDocumentModeCards'
import type {
  BookingDocumentSettingsFormData,
  SignatoryFormValue,
} from './useBookingDocumentSettingsForm'
import type { SignatoryCandidate } from './useCircleSignatoryCandidates'

type Context = {
  ownTemplateIds: string[]
  networkTemplateIds: string[]
  /** Active owners and administrators; null while they load. */
  candidateIds: Set<string> | null
  /** The contract templates rollout: off, the page only edits the document kind. */
  templatesEnabled: boolean
}

/**
 * The mutation input for the form.
 *
 * With the templates rollout on, the document kind follows the signatories: someone signs for
 * the community, every booking gets a contract signed online; nobody, an unsigned report.
 * The network and custom sources share one template field, so the template sent is the one
 * the chosen source's panel shows. Signatories no longer an active owner or administrator are
 * not sent: they are not shown either, and the back would refuse the whole save.
 */
export function toBookingDocumentSettingsInput(
  circleId: string,
  data: BookingDocumentSettingsFormData,
  context: Context
) {
  if (!context.templatesEnabled) {
    return {
      id: circleId,
      bookingDocumentMode: toMandatoryMode(data.bookingDocumentMode),
    }
  }

  const source = data.contractTemplateSource
  let template: string | null = null
  if (source === BookingContractTemplateSource.Custom) {
    template =
      data.contractTemplate &&
      context.ownTemplateIds.includes(data.contractTemplate)
        ? data.contractTemplate
        : (context.ownTemplateIds[0] ?? null)
  } else if (source === BookingContractTemplateSource.Network) {
    template =
      data.contractTemplate &&
      context.networkTemplateIds.includes(data.contractTemplate)
        ? data.contractTemplate
        : null
  }

  const signatories = data.signatories
    .filter(
      (s) =>
        context.candidateIds === null || context.candidateIds.has(s.membership)
    )
    .map((s) => ({
      membership: s.membership,
      functionLabel:
        s.functionLabel.trim() === '' ? null : s.functionLabel.trim(),
    }))

  return {
    id: circleId,
    bookingDocumentMode:
      signatories.length > 0
        ? BookingDocumentMode.ContractRequired
        : BookingDocumentMode.ReportRequired,
    contractTemplateSource: source,
    contractTemplateNetwork:
      source === BookingContractTemplateSource.Network
        ? data.contractTemplateNetwork
        : null,
    contractTemplate: template,
    signatories,
  }
}

/**
 * The signatories the form starts with: nobody for a community producing reports; for a
 * contract community, its chosen signatories, or its owner (who signs when none was chosen).
 */
export function initialSignatories(
  mode: BookingDocumentMode,
  stored: SignatoryFormValue[],
  candidates: SignatoryCandidate[]
): SignatoryFormValue[] {
  if (toMandatoryMode(mode) === BookingDocumentMode.ReportRequired) return []
  if (stored.length > 0) return stored
  const owner = candidates.find(
    (candidate) => candidate.permission === CirclePermissionType.Owner
  )
  return owner
    ? [
        {
          membership: owner.membershipId,
          functionLabel: owner.communityRole ?? '',
        },
      ]
    : []
}
