import { createContext, useContext, useMemo } from 'react'

import { serializeBookingDeepLink } from '@/components/views/pooling/show/deepLink/bookingDeepLink'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import type { SearchState } from './searchParams'

/**
 * What a link to a material page carries from the search (COM-274): the dates and quantity
 * looked for, so "Réserver" opens the page on the period step already filled. The page reads
 * them with `useBookingDeepLink`. Who books is the app's global context, the same for the
 * search and the page (COM-269): no `for` travels.
 */
export type MaterialLinkCriteria = {
  from: string | null
  to: string | null
  qty: number | null
}

export const NO_LINK_CRITERIA: MaterialLinkCriteria = {
  from: null,
  to: null,
  qty: null,
}

export const materialLinkCriteria = (
  state: Pick<SearchState, 'from' | 'to' | 'qty'>
): MaterialLinkCriteria => ({
  from: state.from,
  // An end means nothing without a start.
  to: state.from ? state.to : null,
  qty: state.qty,
})

type LinkOptions = {
  /** Open the period step (`book=1`): the booking action of the preview. */
  book?: boolean
  /** Quantity picked in the preview, over the search's. */
  quantity?: number | null
}

/**
 * The material page URL, e.g. `/pooling/barnum?book=1&start=2026-06-14&qty=40`. One unit is
 * the page's default and is left out; so is everything the search did not set.
 */
export const materialLink = (
  slug: string,
  criteria: MaterialLinkCriteria,
  { book = false, quantity }: LinkOptions = {}
): string => {
  const qty = quantity ?? criteria.qty

  return serializeBookingDeepLink(generatePath(PoolingRoutes.Show, { slug }), {
    book,
    start: criteria.from,
    end: criteria.from ? criteria.to : null,
    qty: qty !== null && qty > 1 ? qty : null,
  })
}

/** Criteria of the search the links are built in; none outside a search page. */
export const MaterialLinkContext =
  createContext<MaterialLinkCriteria>(NO_LINK_CRITERIA)

export const useMaterialLinkCriteria = (): MaterialLinkCriteria =>
  useContext(MaterialLinkContext)

/** Link criteria of the current search, for `MaterialLinkContext`. */
export const useSearchMaterialLinkCriteria = (
  state: Pick<SearchState, 'from' | 'to' | 'qty'>
): MaterialLinkCriteria => {
  const { from, to, qty } = state

  return useMemo(() => materialLinkCriteria({ from, to, qty }), [from, to, qty])
}
