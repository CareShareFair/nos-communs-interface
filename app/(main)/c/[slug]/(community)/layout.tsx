'use client'

import { useQuery } from '@apollo/client/react'
import type { ReactNode } from 'react'

import { ContextualUserSpaceLayout } from '@/components/templates/AccountManagement/inUserSpace'
import { HubLayout } from '@/components/templates/Hub/HubLayout'
import { CommunitySpaceHeader } from '@/components/views/circles/my/CommunitySpaceHeader'
import { CommunityProvider } from '@/contexts/Circles/CommunityContext'
import { EditFormCircleDocument } from '@/graphql/api/generated'
import { useCommunitySwitcher } from '@/hooks/useCommunitySwitcher'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, OutletProvider, useParams } from '@/routing'

/**
 * Community space chrome: the single ProfileSidebar rail
 * (`ContextualUserSpaceLayout`) plus a persistent identity header and a
 * horizontal section nav around the page content. Covers every facet of the
 * community object (overview, members, settings); only the page content below
 * the nav swaps on navigation. Materials/bookings stay in the sibling
 * `(workspace)` group without this chrome.
 *
 * Fetches the circle once for the whole space and populates the
 * CommunityContext consumed by the header and the settings form blocks.
 */
const CommunitySpaceShell = ({ children }: { children: ReactNode }) => {
  const { slug } = useParams<{ slug: string }>()
  const { data } = useQuery(EditFormCircleDocument, {
    variables: { id: generatePath(CommunitiesRoutes.IRI, { slug: slug! }) },
    skip: !slug,
  })

  useCommunitySwitcher(data?.circle)

  return (
    <OutletProvider
      value={
        <HubLayout header={<CommunitySpaceHeader />}>{children}</HubLayout>
      }
    >
      <ContextualUserSpaceLayout />
    </OutletProvider>
  )
}

export default function CommunitySpaceLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <CommunityProvider>
      <CommunitySpaceShell>{children}</CommunitySpaceShell>
    </CommunityProvider>
  )
}
