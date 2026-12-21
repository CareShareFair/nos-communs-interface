import {
  CommunitiesRoutes,
  NetworksRoutes,
  PoolingRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

/** Stable references for RequireAuth — avoids re-running grants on every App render. */
export type RequireAuthGrant = {
  attribute: string
  buildResource: (identifier: string) => string
  resourceParamKey?: string
}

function buildCommunityIri(slug: string): string {
  return generatePath(CommunitiesRoutes.IRI, { slug })
}

function buildNetworkIri(slug: string): string {
  return generatePath(NetworksRoutes.IRI, { slug })
}

function buildPoolingMaterialIri(slug: string): string {
  return generatePath(PoolingRoutes.IRI, { slug })
}

function buildUserIri(slug: string): string {
  return generatePath(UserRoutes.IRI, { slug })
}

function buildUserListIri(slug: string): string {
  return `/user_lists/${slug}`
}

function buildPlanIri(id: string): string {
  return `/plans/${id}`
}

export const grantCommunityAccessDashboard: RequireAuthGrant = {
  attribute: 'accessDashboard',
  buildResource: buildCommunityIri,
}

export const grantCommunityEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildCommunityIri,
}

export const grantCommunityManageMembers: RequireAuthGrant = {
  attribute: 'manageMembers',
  buildResource: buildCommunityIri,
}

/** Network child routes under `n/:slug` where `slug` is the network (default param). */
export const grantNetworkEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildNetworkIri,
}

/**
 * Material edit under `c/:communitySlug/...` or `n/:networkSlug/...` — resource is the parent segment.
 */
export const grantCommunityAccessDashboardBySlugParam: RequireAuthGrant = {
  attribute: 'accessDashboard',
  resourceParamKey: 'slug',
  buildResource: buildCommunityIri,
}

export const grantNetworkEditBySlugParam: RequireAuthGrant = {
  attribute: 'edit',
  resourceParamKey: 'slug',
  buildResource: buildNetworkIri,
}

export const grantPoolingMaterialEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildPoolingMaterialIri,
}

export const grantAdminUserEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildUserIri,
}

export const grantAdminCommunityEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildCommunityIri,
}

export const grantAdminMaterialEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildPoolingMaterialIri,
}

export const grantAdminPlanEdit: RequireAuthGrant = {
  attribute: 'edit',
  resourceParamKey: 'id',
  buildResource: buildPlanIri,
}

export const grantUserListEdit: RequireAuthGrant = {
  attribute: 'edit',
  buildResource: buildUserListIri,
}
