'use client'

import type { ReactNode } from 'react'

import { RequireAuth } from '@/auth/RequireAuth'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { OutletProvider } from '@/routing'

/**
 * Admin area (`/admin/*`), gated by `RequireAuth permission="ROLE_ADMIN"`.
 * `AdminLayout` (its own sidebar, outside the marketing `Layout`) renders the
 * child page through its `<Outlet/>`, fed by `OutletProvider`. Per-page grant
 * checks (user/community/material/plan edit) are added on those pages.
 */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth permission="ROLE_ADMIN">
      <OutletProvider value={children}>
        <AdminLayout />
      </OutletProvider>
    </RequireAuth>
  )
}
