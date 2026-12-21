import { reachableSpaceUrl } from '@/config/env'

/**
 * Where to send a browser standing on an address its space has moved away from, or null to stay.
 *
 * A space answers on one address: the customer's own domain once it serves, the conventional
 * subdomain until then. The subdomain keeps serving — old links, bookmarks and open tabs still
 * land on it — but only to hand over to the address the API names, on the page that was asked
 * for. Hosts are compared without their port, which only a locally opened space carries.
 */
export const canonicalRedirectTarget = (
  canonicalUrl: string | null,
  location: Pick<Location, 'hostname' | 'host' | 'pathname' | 'search' | 'hash'>
): string | null => {
  if (!canonicalUrl) return null

  try {
    const target = new URL(reachableSpaceUrl(canonicalUrl, location.host))

    if (target.hostname.toLowerCase() === location.hostname.toLowerCase()) {
      return null
    }

    target.pathname = location.pathname
    target.search = location.search
    target.hash = location.hash

    return target.toString()
  } catch {
    return null
  }
}
