import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { canonicalise } from '@/components/admin/list/core/canonicalise'
import {
  emptyListSpec,
  LIST_SPEC_BOUNDS,
} from '@/components/admin/list/core/listSpec'
import { toSpecVariable } from '@/components/admin/list/listServer'
import type {
  ListValueLabelsRequest,
  ListValueTransport,
} from '@/components/admin/list/useListValues'
import {
  AdminMaterialsNetworkValuesDocument,
  MaterialCategorySelectDocument,
} from '@/graphql/api/generated'

/**
 * The names of the categories and networks a clause of the materials list holds (its values are
 * slugs). Categories come from the category picker's query (the one the bulk « Appliquer la
 * catégorie » loads anyway), networks from their admin list (`slug in`, demo included). A slug
 * not found reads as itself. Searching them is the facet's job (`ValueSearchFilterForm`).
 */
const NONE: readonly string[] = []

function useCategoryNames(slugs: readonly string[]) {
  // Same variables as the picker: one cached answer for both.
  const { data } = useQuery(MaterialCategorySelectDocument, {
    variables: { first: 100 },
    skip: slugs.length === 0,
  })
  return useMemo(
    () =>
      Object.fromEntries(
        (data?.materialCategories?.edges ?? []).flatMap((edge) =>
          edge?.node?.slug && edge.node.name
            ? [[edge.node.slug, edge.node.name]]
            : []
        )
      ) as Record<string, string>,
    [data]
  )
}

function useNetworkNames(slugs: readonly string[]) {
  const variables = useMemo(
    () => ({
      spec: toSpecVariable(
        canonicalise({
          ...emptyListSpec('network'),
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
    [slugs]
  )
  const { data } = useQuery(AdminMaterialsNetworkValuesDocument, {
    variables,
    skip: slugs.length === 0,
  })
  return useMemo(
    () =>
      Object.fromEntries(
        (data?.adminNetworks?.edges ?? []).flatMap((edge) =>
          edge?.node ? [[edge.node.slug, edge.node.name]] : []
        )
      ) as Record<string, string>,
    [data]
  )
}

function useLabels(requests: readonly ListValueLabelsRequest[]) {
  const valuesOf = (source: string) =>
    requests.find((request) => request.source === source)?.values ?? NONE
  const category = useCategoryNames(valuesOf('category'))
  const network = useNetworkNames(valuesOf('network'))
  return useMemo(() => ({ category, network }), [category, network])
}

export const MATERIALS_VALUE_TRANSPORT: ListValueTransport = { useLabels }
