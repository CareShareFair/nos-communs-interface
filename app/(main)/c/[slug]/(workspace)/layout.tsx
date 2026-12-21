'use client'

import type { ReactNode } from 'react'

import { ContextualUserSpaceLayout } from '@/components/templates/AccountManagement/inUserSpace'
import { OutletProvider } from '@/routing'

/** Community workspace chrome: profile sidebar around the child route. */
export default function CommunityWorkspaceLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <OutletProvider value={children}>
      <ContextualUserSpaceLayout />
    </OutletProvider>
  )
}
