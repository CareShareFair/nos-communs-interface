import { useApolloClient, useMutation } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import type { CommunityTypeValue } from '@/components/molecules/Form/Circles/CircleForm/newCircle/types'
import {
  NetworkBuilder_CreateCommunityDocument,
  NetworkCommunitiesViewDocument,
  NetworkShowView_NetworkDocument,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'

type Input = {
  name: string
  type: CommunityTypeValue
  /** IRIs of the parent communities; empty attaches the community to the network itself. */
  parents: string[]
}

/**
 * Creates a community in the network from its name and kind only, then refetches the
 * network so the graph and the panel lists pick it up. Resolves to the new community's IRI,
 * or null when it failed (an error toast has been shown).
 */
export const useQuickCreateCommunity = (networkIri: string) => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const client = useApolloClient()
  const [createCommunity, { loading }] = useMutation(
    NetworkBuilder_CreateCommunityDocument,
    {
      refetchQueries: [
        {
          query: NetworkShowView_NetworkDocument,
          variables: { id: networkIri },
        },
        {
          query: NetworkCommunitiesViewDocument,
          variables: { id: networkIri },
        },
      ],
      awaitRefetchQueries: true,
    }
  )

  const create = useCallback(
    async ({ name, type, parents }: Input): Promise<string | null> => {
      const trimmed = name.trim()
      if (!trimmed) return null
      try {
        const result = await createCommunity({
          variables: {
            input: {
              name: trimmed,
              type,
              indexable: true, // Nos Communs (chantier 4) : `false` = « invisible aux non-membres »
              networks: [networkIri],
              ...(parents.length > 0 && { parents }),
            },
          },
        })
        const circle = result.data?.createCircle?.circle
        if (!circle) throw new Error('createCircle returned no circle')
        captureEvent('community_created', {
          community_id: circle.id,
          community_slug: circle.slug,
          community_name: trimmed,
          community_type: type,
          source: 'network_builder',
          parents_count: parents.length,
        })
        // Check whichever network query is cached on the current page.
        const network =
          client.readQuery({
            query: NetworkCommunitiesViewDocument,
            variables: { id: networkIri },
          })?.network ??
          client.readQuery({
            query: NetworkShowView_NetworkDocument,
            variables: { id: networkIri },
          })?.network
        const edges = network?.circles?.edges ?? []
        const totalCount = network?.circles?.totalCount ?? edges.length
        const truncated = totalCount > edges.length
        const inNetwork =
          !network ||
          truncated ||
          edges.some((edge) => edge?.node?.id === circle.id)
        if (!inNetwork) {
          toast.warning(
            t('toasts:networks.builder.create.notInNetwork', { name: trimmed })
          )
          // It exists anyway: report it as created so the form does not invite a duplicate.
          return circle.id
        }
        toast.success(
          t('toasts:networks.builder.create.success', { name: trimmed })
        )
        return circle.id
      } catch {
        toast.error(t('toasts:networks.builder.create.error'))
        return null
      }
    },
    [captureEvent, client, createCommunity, networkIri, t]
  )

  return { create, loading }
}
