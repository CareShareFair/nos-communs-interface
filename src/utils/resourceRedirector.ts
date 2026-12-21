import { ApolloClient } from '@apollo/client'

import {
  CommunitiesRoutes,
  NetworksRoutes,
  PoolingRoutes,
  StaticPagesRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import { refetchMaterialBookingQueries } from '@/utils/refetchMaterialBookingQueries'

/**
 * Resource types that can be redirected to
 */
export type ResourceType =
  'material' | 'material_booking' | 'circle' | 'network' | 'user' | 'unknown'

/**
 * Configuration for a redirect
 */
export interface RedirectConfig {
  /** The route to navigate to (with params already filled) */
  route: string
  /**
   * Whether a context switch is required before navigation.
   * @deprecated Context switching is now driven by the notification scope
   * (see notificationScope.ts + RedirectView). This heuristic remains only as a
   * fallback for older emails / pre-migration notifications that carry no scope.
   */
  requiresContextSwitch?: boolean
  /**
   * The context IRI to switch to (if requiresContextSwitch is true).
   * @deprecated See requiresContextSwitch.
   */
  contextIri?: string
  /** Optional function to refetch queries after navigation */
  refetchQueries?: (client: ApolloClient, iri: string) => Promise<void>
}

/**
 * Extracts the resource type from an IRI
 */
export function getResourceTypeFromIri(iri: string): ResourceType {
  if (!iri || typeof iri !== 'string') return 'unknown'
  const trimmed = iri.trim()
  if (trimmed.includes('/materials/')) return 'material'
  if (trimmed.includes('/material_bookings/')) return 'material_booking'
  if (trimmed.includes('/circles/')) return 'circle'
  if (trimmed.includes('/networks/')) return 'network'
  if (trimmed.includes('/users/')) return 'user'
  return 'unknown'
}

/**
 * Extracts the identifier (slug or id) from an IRI
 * Examples:
 * - /materials/my-material-slug -> my-material-slug
 * - /material_bookings/123 -> 123
 * - /circles/my-circle -> my-circle
 */
export function extractIdentifierFromIri(iri: string): string | null {
  if (!iri || typeof iri !== 'string') return null
  const trimmed = iri.trim()
  const segments = trimmed.split('/').filter(Boolean)
  const last = segments[segments.length - 1]
  return last || null
}

/**
 * Gets the redirect configuration for a given IRI and action
 */
export function getRedirectConfig(
  iri: string,
  action: string,
  currentContextIri?: string | null
): RedirectConfig | null {
  // Handle actions that do not require an IRI
  switch (action) {
    case 'addMaterial':
      return {
        route: PoolingRoutes.New,
      }
    case 'preferences':
      return {
        route: UserRoutes.MyPreferences,
      }
    case 'discoverCommunities':
      return {
        route: CommunitiesRoutes.Discover,
      }
    default:
      break
  }

  if (!iri) {
    // Invalid redirect - missing IRI
    return {
      route: StaticPagesRoutes.Home,
    }
  }

  const resourceType = getResourceTypeFromIri(iri)
  const identifier = extractIdentifierFromIri(iri)

  if (!identifier) return null

  // Material bookings
  if (resourceType === 'material_booking') {
    if (action === 'view') {
      return {
        route: generatePath(PoolingRoutes.MyBookingShow, { id: identifier }),
        refetchQueries: refetchMaterialBookingQueries,
      }
    }
    // Only 'view' action is supported for bookings
    return {
      route: generatePath(PoolingRoutes.MyBookingShow, { id: identifier }),
      refetchQueries: refetchMaterialBookingQueries,
    }
  }

  // Materials
  if (resourceType === 'material') {
    switch (action) {
      case 'view':
        return {
          route: generatePath(PoolingRoutes.Show, { slug: identifier }),
        }
      case 'edit':
        return {
          route: generatePath(PoolingRoutes.EditMyMaterial, {
            slug: identifier,
          }),
        }
      case 'calendar':
        return {
          route: generatePath(PoolingRoutes.Calendar, { slug: identifier }),
        }
      case 'logBook':
        return {
          route: generatePath(PoolingRoutes.MaterialMaintenanceLogBook, {
            slug: identifier,
          }),
        }
      default:
        // Default to view
        return {
          route: generatePath(PoolingRoutes.Show, { slug: identifier }),
        }
    }
  }

  // Circles
  if (resourceType === 'circle') {
    const circleIri = iri
    const isAlreadyInContext = currentContextIri === circleIri

    switch (action) {
      case 'view':
        // Public view, no context switch needed
        return {
          route: generatePath(CommunitiesRoutes.Show, { slug: identifier }),
        }
      case 'dashboard':
        return {
          route: generatePath(CommunitiesRoutes.Dashboard, {
            slug: identifier,
          }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: circleIri,
        }
      case 'members':
        return {
          route: generatePath(CommunitiesRoutes.Members, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: circleIri,
        }
      case 'networks':
        return {
          route: generatePath(CommunitiesRoutes.Networks, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: circleIri,
        }
      case 'edit':
        return {
          route: generatePath(CommunitiesRoutes.Edit, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: circleIri,
        }
      case 'settings':
        // Settings is the same as edit for circles
        return {
          route: generatePath(CommunitiesRoutes.Edit, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: circleIri,
        }
      default:
        // Default to public view
        return {
          route: generatePath(CommunitiesRoutes.Show, { slug: identifier }),
        }
    }
  }

  // Networks
  if (resourceType === 'network') {
    const networkIri = iri
    const isAlreadyInContext = currentContextIri === networkIri

    switch (action) {
      case 'dashboard':
      case 'view':
      case 'show':
        return {
          route: generatePath(NetworksRoutes.Dashboard, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: networkIri,
        }
      case 'members':
        return {
          route: generatePath(NetworksRoutes.Members, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: networkIri,
        }
      case 'materials':
        return {
          route: generatePath(NetworksRoutes.Materials, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: networkIri,
        }
      // The licence page, from the licence expiry e-mails.
      case 'subscription':
        return {
          route: generatePath(NetworksRoutes.SettingsSubscription, {
            slug: identifier,
          }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: networkIri,
        }
      default:
        return {
          route: generatePath(NetworksRoutes.Dashboard, { slug: identifier }),
          requiresContextSwitch: !isAlreadyInContext,
          contextIri: networkIri,
        }
    }
  }

  // Users
  if (resourceType === 'user') {
    if (action === 'view') {
      return {
        route: generatePath(UserRoutes.Profile, { slug: identifier }),
      }
    }
    // Only 'view' action is supported for users
    return {
      route: generatePath(UserRoutes.Profile, { slug: identifier }),
    }
  }

  // Unknown resource type
  return null
}
