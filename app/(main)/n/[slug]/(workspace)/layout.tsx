'use client'

import type { ReactNode } from 'react'

import { ContextualUserSpaceLayout } from '@/components/templates/AccountManagement/inUserSpace'
import { OutletProvider } from '@/routing'

/** Network workspace chrome: profile sidebar around the child route. */
export default function NetworkWorkspaceLayout({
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
