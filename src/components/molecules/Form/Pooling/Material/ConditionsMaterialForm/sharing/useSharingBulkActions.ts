import { useApolloClient } from '@apollo/client/react'
import { useCallback, useState } from 'react'

import { SharingPanel_CandidateIrisDocument } from '@/graphql/api/generated'
import { usePeriodConfigStore } from '@/stores/pooling/periodConfigStore'

import {
  parseSharingIris,
  SECTION_ALL,
  SECTION_ENABLED,
  SECTION_OUT_OF_SCOPE,
  SECTION_WITHOUT_NETWORK,
  SHARING_BULK_CONFIRM_THRESHOLD,
  SharingCandidateIri,
} from './sharingTypes'

export interface PendingBulk {
  action: 'enable' | 'disable'
  targetCount: number
  scopeLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export interface SharingBulkActionsOptions {
  materialId: string | null
  ownerCircleIris: string[]
  applyBulk: (targets: SharingCandidateIri[], enable: boolean) => void
}

export interface SharingBulkActions {
  busy: boolean
  pending: PendingBulk | null
  /** Fetches the exhaustive IRI list for the scope, then applies (or asks). */
  run: (
    action: 'enable' | 'disable',
    sectionKey: string,
    scopeLabel: string
  ) => void
}

/**
 * Bulk enable/disable driven by the exhaustive candidate IRI list, fetched on
 * click rather than on page load: this is what lets a bulk action reach the
 * communities that server-side pagination never rendered.
 */
export const useSharingBulkActions = ({
  materialId,
  ownerCircleIris,
  applyBulk,
}: SharingBulkActionsOptions): SharingBulkActions => {
  const client = useApolloClient()
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<PendingBulk | null>(null)

  const run = useCallback(
    (action: 'enable' | 'disable', sectionKey: string, scopeLabel: string) => {
      setBusy(true)
      client
        .query({
          query: SharingPanel_CandidateIrisDocument,
          variables: {
            materialId,
            ownerCircleIris,
            networkId: sectionResolvesToNetwork(sectionKey) ? sectionKey : null,
            withoutNetwork: sectionKey === SECTION_WITHOUT_NETWORK,
            searchTerms: null,
          },
          fetchPolicy: 'network-only',
        })
        .then(({ data }) => {
          const iris = parseSharingIris(
            data?.materialSharingCandidateIris?.irisJson
          )
          const state = usePeriodConfigStore.getState()
          const targets = iris.filter((candidate) =>
            action === 'enable'
              ? !state.isCommunitySelected(candidate.iri)
              : state.isCommunitySelected(candidate.iri) && !candidate.isOwner
          )
          if (targets.length === 0) return

          if (targets.length > SHARING_BULK_CONFIRM_THRESHOLD) {
            setPending({
              action,
              targetCount: targets.length,
              scopeLabel,
              onConfirm: () => {
                applyBulk(targets, action === 'enable')
                setPending(null)
              },
              onCancel: () => setPending(null),
            })
          } else {
            applyBulk(targets, action === 'enable')
          }
        })
        .finally(() => {
          setBusy(false)
        })
    },
    [client, materialId, ownerCircleIris, applyBulk]
  )

  return { busy, pending, run }
}

/** All / enabled / out-of-scope / networkless filters are not a network section. */
function sectionResolvesToNetwork(sectionKey: string): boolean {
  return ![
    SECTION_ALL,
    SECTION_ENABLED,
    SECTION_OUT_OF_SCOPE,
    SECTION_WITHOUT_NETWORK,
  ].includes(sectionKey)
}
