import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import type { ListSpec } from '@/components/admin/list/core/listSpec'
import {
  groupsByPairs,
  pairGroupHeaderMap,
  useGroupedListRows,
} from '@/components/admin/list/useGroupedListRows'

import { useUsersOfPairs } from './useAdminUsersGroupedList'
import { useAdminUsersList } from './useAdminUsersList'
import { USER_LIST_CONFIG } from './userListConfig'

const U = 'admin:list.users'

/**
 * The rows of the users list for a spec, by the transport its grouping needs: the collection
 * (`adminUsers`) ungrouped or grouped by a single-valued field, the (user, group) pairs grouped
 * by community or network. Both give the same shape; `grouped` holds what only pairs have, and
 * `groups` their headers.
 */
export function useAdminUsersListing(
  spec: ListSpec,
  page: number,
  pageSize: number
) {
  const { t } = useTranslation()
  const multi = groupsByPairs(USER_LIST_CONFIG, spec)
  const groupField = spec.groupBy
    ? fieldOf(USER_LIST_CONFIG, spec.groupBy)
    : undefined
  const flat = useAdminUsersList(spec, page, pageSize, !multi)
  const pairs = useGroupedListRows(
    spec,
    page,
    pageSize,
    multi,
    useUsersOfPairs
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
        : t(`${U}.group.${header.value === null ? 'people' : 'members'}`, {
            count: total,
          }) +
            (onPage < total
              ? ` ${t(`${U}.group.onPage`, { count: onPage })}`
              : '')
    })
  }, [multi, groupField, pairs.headers, t])

  // Grouped by a single-valued field, the headers come from the facets (`useListGroups`),
  // read under the page's count transport.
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

export type AdminUsersListing = ReturnType<typeof useAdminUsersListing>

/** « 12 résultats », or grouped by community « 12 personnes · 17 appartenances ». */
export function resultsLabel(
  listing: AdminUsersListing,
  t: (key: string, options?: Record<string, unknown>) => string
): string {
  if (listing.totalCount === undefined) return ''
  if (listing.grouped)
    return `${t(`${U}.people`, { count: listing.grouped.totalRows ?? 0 })} · ${t(
      `${U}.memberships`,
      { count: listing.grouped.totalPairs ?? 0 }
    )}`
  return t('admin:list.results', { count: listing.totalCount })
}
