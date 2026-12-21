'use client'

import type { ReactNode } from 'react'

import { ContextualUserSpaceLayout } from '@/components/templates/AccountManagement/inUserSpace'
import { HubLayout } from '@/components/templates/Hub/HubLayout'
import { OutletProvider } from '@/routing'

/**
 * Account configuration hub: keeps the main ProfileSidebar and renders the
 * profile/preferences sub-menu around the page content.
 */
export default function AccountHubLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <OutletProvider value={<HubLayout>{children}</HubLayout>}>
      <ContextualUserSpaceLayout />
    </OutletProvider>
  )
}
