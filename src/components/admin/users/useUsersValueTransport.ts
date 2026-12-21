import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { canonicalise } from '@/components/admin/list/core/canonicalise'
import {
  emptyListSpec,
  LIST_SPEC_BOUNDS,
  type ListEntity,
} from '@/components/admin/list/core/listSpec'
import { toSpecVariable } from '@/components/admin/list/listServer'
import type {
  ListValueLabelsRequest,
  ListValueTransport,
} from '@/components/admin/list/useListValues'
import {
  AdminUsersCommunityValuesDocument,
  AdminUsersNetworkValuesDocument,
} from '@/graphql/api/generated'

/**
 * The names of the communities and networks a clause of the users list holds (its values are
 * slugs): read through their own admin lists (`adminCircles`, `adminNetworks` with a ListSpec,
 * `slug in`), demo records included since a user may belong to one. Searching them is the
 * facet's job (`ValueSearchFilterForm`).
 */
const ENTITY_OF: Record<string, ListEntity> = {
  community: 'community',
  network: 'network',
}

type Edges =
  | readonly ({ node?: { slug: string; name: string } | null } | null)[]
  | null
  | undefined

const labelsOf = (edges: Edges): Record<string, string> =>
  Object.fromEntries(
    (edges ?? []).flatMap((edge) =>
      edge?.node ? [[edge.node.slug, edge.node.name]] : []
    )
  )

/** The records of one source whose slug is among `slugs`; nothing asked without any. */
function useNames(source: string, slugs: readonly string[]) {
  const variables = useMemo(
    () => ({
      spec: toSpecVariable(
        canonicalise({
          ...emptyListSpec(ENTITY_OF[source]),
          includeDemo: true,
          filters: [
            {
              field: 'slug',
              op: 'in',
              values: slugs.slice(0, LIST_SPEC_BOUNDS.maxValues),
            },
          ],
        })
      ),
      first: LIST_SPEC_BOUNDS.maxValues,
    }),
    [source, slugs]
  )
  const communities = useQuery(AdminUsersCommunityValuesDocument, {
    variables,
    skip: slugs.length === 0 || source !== 'community',
  })
  const networks = useQuery(AdminUsersNetworkValuesDocument, {
    variables,
    skip: slugs.length === 0 || source !== 'network',
  })
  return useMemo(
    () =>
      source === 'community'
        ? labelsOf(communities.data?.adminCircles?.edges)
        : labelsOf(networks.data?.adminNetworks?.edges),
    [source, communities.data, networks.data]
  )
}

const NONE: readonly string[] = []

function useLabels(requests: readonly ListValueLabelsRequest[]) {
  const valuesOf = (source: string) =>
    requests.find((request) => request.source === source)?.values ?? NONE
  const community = useNames('community', valuesOf('community'))
  const network = useNames('network', valuesOf('network'))
  return useMemo(() => ({ community, network }), [community, network])
}

export const USERS_VALUE_TRANSPORT: ListValueTransport = { useLabels }
