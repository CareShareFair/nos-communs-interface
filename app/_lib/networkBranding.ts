import { headers } from 'next/headers'
import { cache } from 'react'

import { apiUrlForHost, env } from '@/config/env'
import type { NetworkBranding } from '@/contexts/BrandingContext'

import { serverGraphql } from './serverGraphql'

export type { NetworkBranding }

/**
 * The visual identity of the dedicated space this request came in on, resolved on the server.
 *
 * ## Why this cannot happen in the browser
 *
 * The branding has to be in the first HTML the server sends. Fetched after hydration, a
 * territory's page would render in Communo's yellow for as long as the round trip takes and
 * then repaint — and that flash is precisely the moment this feature exists to prevent, the
 * one an elected official sees on a projector. The application is still a client-only SPA
 * behind `AppSkeleton`, so the skeleton is what that flash would be made of.
 *
 * ## Which API this asks
 *
 * The tenant's, not the platform's. `HostNetworkResolver` reads its scope from the Host it is
 * called on, so asking `api.communo.app` from `ville-x.espaces.communo.app` would answer for
 * the shared platform — no branding, silently. `apiUrlForHost` already encodes the twin
 * convention for the browser; on the server there is no `window`, so the Host header stands in
 * for `window.location.host`.
 */
const QUERY = `query ServerCurrentNetworkBranding {
  currentNetworkBranding {
    networkSlug
    networkName
    logoUrl
    faviconUrl
    primaryColor
    primaryTextColor
    backgroundColorLight
    backgroundColorDark
    customCss
    canonicalUrl
  }
}`

/**
 * Null on the shared platform, and null on any failure.
 *
 * Both are the same answer to the client — "wear Communo's identity" — and collapsing them is
 * deliberate: a branding lookup that fails must degrade to the platform's own look, never to a
 * half-painted page or a 500. The API being slow or down is not a reason not to serve the app.
 */
// Nos Communs (étude parcours, lot C1, 14 déc. 2026) : `cache` de React garde la réponse
// le temps d'UNE requête seulement (métadonnées, mise en page, thème la demandent chacun) :
// une seule question à l'API par page au lieu de trois, et toujours aucune réponse gardée
// d'une page à l'autre (voir plus bas pourquoi).
export const currentNetworkBranding = cache(
  async (): Promise<NetworkBranding | null> => {
    const host = (await headers()).get('host')
    if (!host) return null

    const apiOrigin = apiUrlForHost(env.API_URL, host)
    if (!apiOrigin) return null

    // Uncached, and the five minutes it used to hold were not a tuning choice — they were the
    // bug. An admin picks a colour, reloads their space and sees the old one; picks another,
    // sees the first; concludes the feature does not work. A network's identity is edited by
    // someone who then looks at the page, so the only correct staleness here is none.
    //
    // The cost is one small query per server render, to the API twin on the same host. That is
    // the right trade for a value whose whole purpose is to be seen immediately.
    const data = await serverGraphql<{
      currentNetworkBranding: NetworkBranding | null
    }>(QUERY, {}, 0, apiOrigin)

    return data?.currentNetworkBranding ?? null
  }
)
