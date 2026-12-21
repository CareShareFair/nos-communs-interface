import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import {
  AdminListCountsDocument,
  AdminListFacetsDocument,
} from '@/graphql/api/generated'

import { toCanonicalJson } from './core/canonicalise'
import { LIST_SPEC_BOUNDS, type ListSpec } from './core/listSpec'
import { toSpecVariable } from './listServer'
import type {
  ListCounts,
  ListCountTransport,
  ListFacetBucket,
  ListFacets,
} from './useListCount'

/** At most this many specs per `adminListCounts` call (the server refuses more). */
export const ADMIN_LIST_COUNTS_MAX = 8

export const parseCounts = (json: string | undefined): number[] | undefined => {
  if (json === undefined) return undefined
  try {
    const parsed: unknown = JSON.parse(json)
    return Array.isArray(parsed) && parsed.every((n) => typeof n === 'number')
      ? parsed
      : undefined
  } catch {
    return undefined
  }
}

const isBucket = (value: unknown): value is ListFacetBucket =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as ListFacetBucket).count === 'number' &&
  ((value as ListFacetBucket).value === null ||
    typeof (value as ListFacetBucket).value === 'string')

export const parseFacets = (
  json: string | undefined
): Record<string, ListFacetBucket[]> | undefined => {
  if (json === undefined) return undefined
  try {
    const parsed: unknown = JSON.parse(json)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return undefined
    return Object.fromEntries(
      Object.entries(parsed).map(([field, buckets]) => [
        field,
        Array.isArray(buckets) ? buckets.filter(isBucket) : [],
      ])
    )
  } catch {
    return undefined
  }
}

/** The totals of up to eight specs in one `adminListCounts` call. */
export function useAdminListCounts(specs: readonly ListSpec[]): ListCounts {
  const key = specs.map(toCanonicalJson).join('\n')
  const variables = useMemo(
    () => ({
      specs: specs.slice(0, ADMIN_LIST_COUNTS_MAX).map(toSpecVariable),
    }),
    // The canonical JSON is the identity of the specs: a new array of equal specs is no change.
    [key]
  )
  const { data, loading, error } = useQuery(AdminListCountsDocument, {
    variables,
    skip: specs.length === 0,
  })
  const counts = parseCounts(data?.adminListCounts?.countsJson)
  return {
    counts: specs.map((_, index) => counts?.[index]),
    loading,
    failed: !!error,
  }
}

/** The counted values of `fields` under `spec`, by `adminListFacets`, narrowed by `search`. */
export function useAdminListFacets(
  spec: ListSpec | null,
  fields: readonly string[],
  search = ''
): ListFacets {
  const key = spec ? toCanonicalJson(spec) : ''
  const fieldsKey = fields.join(',')
  const variables = useMemo(
    () => ({
      spec: spec ? toSpecVariable(spec) : {},
      fields: [...fields],
      // The server's bound; no search is sent as none (`null`), its own id for Apollo.
      search: search.slice(0, LIST_SPEC_BOUNDS.maxSearchLength) || null,
    }),
    // Same identity rule as above.
    [key, fieldsKey, search]
  )
  const { data, loading } = useQuery(AdminListFacetsDocument, {
    variables,
    skip: spec === null || fields.length === 0,
  })
  return { facets: parseFacets(data?.adminListFacets?.facetsJson), loading }
}

export const ADMIN_LIST_COUNT_TRANSPORT: ListCountTransport = {
  useCounts: useAdminListCounts,
  useFacets: useAdminListFacets,
}
