/**
 * Client-side resolvers for the contextual dashboards (`c/:slug`, `n/:slug`):
 * they validate access and compute the data the contextual guards expose to the
 * page. Run on the client (no server fetch).
 */
import { client } from '@/apollo/main/client'
import { ensureOidcUserFreshForApi } from '@/auth/ensureOidcUserFreshForApi'
import {
  NetworkShowViewLoader_NetworkPreviewDocument,
  type NetworkShowViewLoader_NetworkPreviewQuery,
} from '@/graphql/api/generated'
import {
  grantCommunityAccessDashboard,
  grantCommunityEdit,
  grantCommunityManageMembers,
  grantNetworkEdit,
  type RequireAuthGrant,
} from '@/routes/_hooks/requireAuthGrants'
import {
  CommunitiesRoutes,
  NetworksRoutes,
  StaticPagesRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import type { LoaderFunctionArgs } from '@/routing'
import { generatePath, redirect } from '@/routing'
import { isGranted } from '@/utils/isGranted'

/** Loader data for the whole authenticated area under `c/:slug`. */
export type CommunityContextualSpaceLoaderData = {
  kind: 'community'
  slug: string
}

/** Loader data for the whole authenticated area under `n/:slug` (dashboard, materials, …). */
export type NetworkContextualSpaceLoaderData = {
  kind: 'network'
  slug: string
}

/**
 * Maps the URL under `c/:slug` to the same grant previously used on each child route.
 */
export function grantForCommunityContextualPath(
  pathname: string,
  slug: string
): RequireAuthGrant {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  const segments = normalized.split('/').filter(Boolean)
  if (segments.length < 2 || segments[0] !== 'c') {
    throw redirect(StaticPagesRoutes.Home)
  }
  const pathSlug = decodeURIComponent(segments[1])
  if (pathSlug !== slug) {
    throw redirect(StaticPagesRoutes.Home)
  }

  const rest = segments.slice(2)
  const first = rest[0]
  if (!first) {
    return grantCommunityAccessDashboard
  }
  if (first === 'members') {
    return grantCommunityManageMembers
  }
  if (first === 'settings') {
    return grantCommunityEdit
  }
  return grantCommunityAccessDashboard
}

/**
 * Parent route id for `path: 'c/:slug'` — all child routes share this loader.
 */
export const communityContextualSpaceRouteId =
  'contextual-community-space' as const

/**
 * Parent route id for `path: 'n/:slug'` — all child routes share this loader.
 */
export const networkContextualSpaceRouteId = 'contextual-network-space' as const

export async function communityContextualSpaceClientLoader({
  params,
  request,
}: LoaderFunctionArgs): Promise<CommunityContextualSpaceLoaderData> {
  const slug = params.slug
  if (!slug) {
    throw redirect(StaticPagesRoutes.Home)
  }

  const user = await ensureOidcUserFreshForApi({
    source: 'isGranted',
    operationName: null,
  })
  if (!user?.access_token) {
    throw redirect(generatePath(UserRoutes.Login))
  }

  const pathname = new URL(request.url).pathname
  const grant = grantForCommunityContextualPath(pathname, slug)
  const allowed = await isGranted({
    attribute: grant.attribute,
    resource: grant.buildResource(slug),
    accessToken: user.access_token,
  })
  if (!allowed) {
    throw redirect(generatePath(CommunitiesRoutes.Show, { slug }))
  }

  return { kind: 'community', slug }
}

export async function networkContextualSpaceClientLoader({
  params,
}: LoaderFunctionArgs): Promise<NetworkContextualSpaceLoaderData> {
  const slug = params.slug
  if (!slug) {
    throw redirect(StaticPagesRoutes.Home)
  }

  const user = await ensureOidcUserFreshForApi({
    source: 'isGranted',
    operationName: null,
  })
  if (!user?.access_token) {
    throw redirect(generatePath(UserRoutes.Login))
  }

  const allowed = await isGranted({
    attribute: grantNetworkEdit.attribute,
    resource: grantNetworkEdit.buildResource(slug),
    accessToken: user.access_token,
  })
  if (!allowed) {
    throw redirect(generatePath(NetworksRoutes.MyShow, { slug }))
  }

  return { kind: 'network', slug }
}

/**
 * Route id for `/networks/:slug` — {@link networkShowViewClientLoader} resolves before render
 * whether the user may manage communities (same `edit` grant as the former client-side check).
 */
export const networkShowViewRouteId = 'network-show-view' as const

export type NetworkShowViewNetworkPreview = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<
        NetworkShowViewLoader_NetworkPreviewQuery['networks']
      >['edges']
    >[number]
  >['node']
>

export type NetworkShowViewLoaderData = {
  canManageNetworkCommunities: boolean
  /** Basic network fields loaded by slug before the page renders (logo, title, …). */
  networkPreview: NetworkShowViewNetworkPreview | null
}

export async function networkShowViewClientLoader({
  params,
}: LoaderFunctionArgs): Promise<NetworkShowViewLoaderData> {
  const slug = params.slug
  if (!slug) {
    throw redirect(StaticPagesRoutes.Home)
  }

  const user = await ensureOidcUserFreshForApi({
    source: 'apollo',
    operationName: 'NetworkShowViewLoader_NetworkPreview',
  })
  if (!user?.access_token) {
    throw redirect(generatePath(UserRoutes.Login))
  }

  try {
    const [canManageNetworkCommunities, { data }] = await Promise.all([
      isGranted({
        attribute: grantNetworkEdit.attribute,
        resource: grantNetworkEdit.buildResource(slug),
        accessToken: user.access_token,
      }),
      client.query<NetworkShowViewLoader_NetworkPreviewQuery>({
        query: NetworkShowViewLoader_NetworkPreviewDocument,
        variables: { slug },
        fetchPolicy: 'network-only',
      }),
    ])

    return {
      canManageNetworkCommunities,
      networkPreview: data?.networks?.edges?.[0]?.node ?? null,
    }
  } catch {
    const canManageNetworkCommunities = await isGranted({
      attribute: grantNetworkEdit.attribute,
      resource: grantNetworkEdit.buildResource(slug),
      accessToken: user.access_token,
    })
    return { canManageNetworkCommunities, networkPreview: null }
  }
}
