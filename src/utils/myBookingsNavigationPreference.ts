import {
  CommunitiesRoutes,
  NetworksRoutes,
  PoolingRoutes,
} from '@/routes/_hooks/routes.enum'

const STORAGE_KEY = 'my-bookings-last-tab'

export type MyBookingsLastTab = 'as-owner' | 'requests'

const isMyBookingsLastTab = (v: string | null): v is MyBookingsLastTab =>
  v === 'as-owner' || v === 'requests'

/**
 * “My bookings” list URL: default as-owner; else last tab from localStorage.
 * Matches list view persistence (Zustand persist / localStorage).
 */
export function getPreferredMyBookingsListPath(context?: {
  pathname?: string
  slug?: string
}): string {
  const isCommunityPath = context?.pathname?.startsWith('/c/') === true
  const isNetworkPath = context?.pathname?.startsWith('/n/') === true
  const slug = context?.slug

  const buildContextPath = (tab: MyBookingsLastTab): string => {
    if (isCommunityPath && slug) {
      return tab === 'requests'
        ? CommunitiesRoutes.BookingRequests.replace(':slug', slug)
        : CommunitiesRoutes.BookingAsOwner.replace(':slug', slug)
    }
    if (isNetworkPath && slug) {
      return tab === 'requests'
        ? NetworksRoutes.BookingRequests.replace(':slug', slug)
        : NetworksRoutes.BookingAsOwner.replace(':slug', slug)
    }
    return tab === 'requests'
      ? PoolingRoutes.MyBookingRequests
      : PoolingRoutes.MyBookingAsOwner
  }

  if (typeof window === 'undefined') {
    return buildContextPath('as-owner')
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (isMyBookingsLastTab(raw)) {
      return buildContextPath(raw)
    }
  } catch {
    /* ignore */
  }
  return buildContextPath('as-owner')
}

export function persistMyBookingsLastTab(tab: MyBookingsLastTab): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, tab)
  } catch {
    /* ignore */
  }
}

export function persistMyBookingsTabForRole(role: 'owner' | 'applicant'): void {
  persistMyBookingsLastTab(role === 'owner' ? 'as-owner' : 'requests')
}
