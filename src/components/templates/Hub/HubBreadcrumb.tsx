import { BreadcrumbLink } from '@chakra-ui/react'
import React from 'react'

import { resolveActiveEntry } from '@/components/navigation/navUtils'
import {
  useContextRail,
  useSpaceIdentity,
} from '@/components/navigation/useContextRail'
import {
  BreadcrumbCurrentLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { Link, useLocation } from '@/routing'

import { useHubBreadcrumbExtra } from './hubBreadcrumbExtra'

/**
 * "Space › current entry" breadcrumb, read from the rail itself.
 *
 * It used to walk a `HubNavModel` — including a second level, because the nav had one. With the
 * rail flat, so is this: the space, the entry the rail highlights, then whatever trail the page
 * published through `useHubCrumbs`, which is what lets a deep screen (an endpoint sheet, its
 * journal, one delivery) still say exactly where it is.
 *
 * Deriving it from the same source as the rail means the two can no longer disagree about which
 * section is current — they ask one function, on one model.
 */
export const HubBreadcrumb = () => {
  const { pathname } = useLocation()
  const rail = useContextRail()
  const space = useSpaceIdentity()
  const activeEntry = resolveActiveEntry(rail.sections, pathname)
  const extra = useHubBreadcrumbExtra()?.extra ?? []

  return (
    <BreadcrumbRoot py={2} color="brand.600">
      <BreadcrumbLink asChild>
        <Link to={space.to}>{space.label}</Link>
      </BreadcrumbLink>
      {activeEntry &&
        (extra.length > 0 ? (
          <BreadcrumbLink asChild>
            <Link to={activeEntry.to}>{activeEntry.label}</Link>
          </BreadcrumbLink>
        ) : (
          <BreadcrumbCurrentLink>{activeEntry.label}</BreadcrumbCurrentLink>
        ))}
      {extra.map((crumb, index) =>
        crumb.to && index < extra.length - 1 ? (
          <BreadcrumbLink key={`${crumb.label}-${index}`} asChild>
            <Link to={crumb.to}>{crumb.label}</Link>
          </BreadcrumbLink>
        ) : (
          <BreadcrumbCurrentLink key={`${crumb.label}-${index}`}>
            {crumb.label}
          </BreadcrumbCurrentLink>
        )
      )}
    </BreadcrumbRoot>
  )
}
