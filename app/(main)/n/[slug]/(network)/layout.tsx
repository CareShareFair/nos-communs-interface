'use client'

import type { ReactNode } from 'react'

import { ContextualUserSpaceLayout } from '@/components/templates/AccountManagement/inUserSpace'
import { HubLayout } from '@/components/templates/Hub/HubLayout'
import { NetworkLicenceExpiryBanner } from '@/components/views/networks/my/NetworkLicenceExpiryBanner'
import { NetworkSpaceHeader } from '@/components/views/networks/my/NetworkSpaceHeader'
import { useNetworkContextSwitcher } from '@/hooks/useNetworkContextSwitcher'
import { OutletProvider, useParams } from '@/routing'

/**
 * Network space chrome: the single ProfileSidebar rail
 * (`ContextualUserSpaceLayout`) plus a persistent identity header and a
 * horizontal section nav around the page content. Covers every facet of the
 * network object (overview, communities, members, settings, subscription);
 * only the page content below the nav swaps on navigation. Materials/bookings
 * stay in the sibling `(workspace)` group without this chrome.
 */
export default function NetworkSpaceLayout({
  children,
}: {
  children: ReactNode
}) {
  const { slug } = useParams<{ slug: string }>()
  useNetworkContextSwitcher(slug)
  return (
    <OutletProvider
      value={
        <HubLayout
          header={
            <>
              <NetworkSpaceHeader slug={slug!} />
              <NetworkLicenceExpiryBanner slug={slug!} />
            </>
          }
        >
          {children}
        </HubLayout>
      }
    >
      <ContextualUserSpaceLayout />
    </OutletProvider>
  )
}
