import { useApolloClient } from '@apollo/client/react'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import type { ListSpec } from '@/components/admin/list/core/listSpec'
import {
  groupsByPairs,
  pairGroupHeaderMap,
  useGroupedListRows,
} from '@/components/admin/list/useGroupedListRows'
import { useListRowsQuery } from '@/components/admin/list/useListRowsQuery'
import {
  AdminMaterialsListDocument,
  type AdminMaterialsList_MaterialFragment,
  type AdminMaterialsListQuery,
} from '@/graphql/api/generated'

import type { AdminMaterialListRow } from './adminMaterialListRow'
import { MATERIAL_LIST_CONFIG } from './materialListConfig'
import { useMaterialsOfPairs } from './useMaterialsOfPairs'

const T = 'admin:list.materials'

const connectionOf = (data: AdminMaterialsListQuery | undefined) =>
  data?.adminMaterials
const toRow = (node: AdminMaterialsList_MaterialFragment): AdminMaterialListRow => ({
  ...node,
  rowKey: node.id,
})

/**
 * The materials of a spec's page, by the transport its grouping needs: the collection
 * (`adminMaterials(spec:)`) ungrouped or grouped by a single-valued field, the (material, group)
 * pairs grouped by category or network. Both give the same shape; `grouped` holds what only
 * pairs have, and `groups` their headers.
 */
export function useAdminMaterialsList(
  spec: ListSpec,
  page: number,
  pageSize: number
) {
  const { t } = useTranslation()
  const multi = groupsByPairs(MATERIAL_LIST_CONFIG, spec)
  const groupField = spec.groupBy
    ? fieldOf(MATERIAL_LIST_CONFIG, spec.groupBy)
    : undefined
  const flat = useListRowsQuery(
    AdminMaterialsListDocument,
    connectionOf,
    toRow,
    spec,
    page,
    pageSize,
    !multi
  )
  const pairs = useGroupedListRows(
    spec,
    page,
    pageSize,
    multi,
    useMaterialsOfPairs
  )

  const pairGroups = useMemo(() => {
    if (!multi) return null
    const emptyLabel = groupField?.values
      ? t(groupField.values.emptyLabelKey)
      : t('admin:list.group.empty')
    return pairGroupHeaderMap(pairs.headers, emptyLabel, (header) => {
      const { total, countOnPage: onPage } = header
      return total === undefined
        ? t('admin:list.group.onPage', { count: onPage })
        : t(`${T}.count`, { count: total }) +
            (onPage < total
              ? ` ${t(`${T}.group.onPage`, { count: onPage })}`
              : '')
    })
  }, [multi, groupField, pairs.headers, t])

  if (!multi) return { ...flat, groups: null, grouped: null }
  return {
    rows: pairs.rows,
    totalCount: pairs.totalCount,
    shownTotal: pairs.shownTotal,
    stale: pairs.stale,
    loading: pairs.loading,
    error: pairs.error,
    refusal: pairs.refusal,
    refetch: pairs.refetch,
    groups: pairGroups,
    grouped: { totalRows: pairs.totalRows, totalPairs: pairs.totalPairs },
  }
}

export type AdminMaterialsListing = ReturnType<typeof useAdminMaterialsList>

/** « 12 résultats », or grouped by category « 12 matériels · 17 appartenances ». */
export function materialsResultsLabel(
  listing: AdminMaterialsListing,
  t: (key: string, options?: Record<string, unknown>) => string
): string {
  if (listing.totalCount === undefined) return ''
  if (listing.grouped)
    return `${t(`${T}.count`, { count: listing.grouped.totalRows ?? 0 })} · ${t(
      `${T}.memberships`,
      { count: listing.grouped.totalPairs ?? 0 }
    )}`
  return t('admin:list.results', { count: listing.totalCount })
}

/** Refreshes the rows and every count after a row or bulk action. */
export function useRefreshAdminMaterials() {
  const client = useApolloClient()
  return useCallback(() => {
    void client.refetchQueries({
      include: [
        'AdminMaterialsList',
        'AdminListGroupedRows',
        'AdminMaterialsOfGroupedPage',
        'AdminListCounts',
        'AdminListFacets',
      ],
    })
  }, [client])
}
