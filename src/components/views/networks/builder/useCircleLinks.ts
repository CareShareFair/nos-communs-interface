import { useMutation } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  NetworkBuilder_LinkCirclesDocument,
  NetworkBuilder_UnlinkCirclesDocument,
  NetworkCommunitiesViewDocument,
  NetworkShowView_NetworkDocument,
} from '@/graphql/api/generated'

export type CircleLink = {
  parentId: string
  childId: string
  parentName: string
  childName: string
}

/**
 * Draws and removes parent/child links between two communities of the network, then
 * refetches the network so the graph and the panel lists follow. Removing a link moves the
 * child up to its parent's level (the API links it to its grandparents).
 */
export const useCircleLinks = (networkIri: string) => {
  const { t } = useTranslation()
  const refetch = {
    refetchQueries: [
      { query: NetworkShowView_NetworkDocument, variables: { id: networkIri } },
      { query: NetworkCommunitiesViewDocument, variables: { id: networkIri } },
    ],
    awaitRefetchQueries: true,
  }
  const [linkCircles, { loading: linking }] = useMutation(
    NetworkBuilder_LinkCirclesDocument,
    refetch
  )
  const [unlinkCircles, { loading: unlinking }] = useMutation(
    NetworkBuilder_UnlinkCirclesDocument,
    refetch
  )

  const link = useCallback(
    async ({ parentId, childId, parentName, childName }: CircleLink) => {
      const names = { parent: parentName, child: childName }
      try {
        await linkCircles({
          variables: {
            input: { network: networkIri, parent: parentId, child: childId },
          },
        })
        toast.success(t('toasts:networks.builder.link.success', names))
      } catch {
        toast.error(t('toasts:networks.builder.link.error', names))
      }
    },
    [linkCircles, networkIri, t]
  )

  const unlink = useCallback(
    async ({ parentId, childId, parentName, childName }: CircleLink) => {
      const names = { parent: parentName, child: childName }
      try {
        await unlinkCircles({
          variables: {
            input: { network: networkIri, parent: parentId, child: childId },
          },
        })
        toast.success(t('toasts:networks.builder.unlink.success', names))
      } catch {
        toast.error(t('toasts:networks.builder.unlink.error', names))
      }
    },
    [networkIri, t, unlinkCircles]
  )

  return { link, unlink, busy: linking || unlinking }
}
