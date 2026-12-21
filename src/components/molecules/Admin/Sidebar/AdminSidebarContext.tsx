import React, { createContext, ReactNode, use, useState } from 'react'

interface AdminSidebarContextType {
  isCollapsed: boolean
  toggle: () => void
  collapse: () => void
  expand: () => void
}

const AdminSidebarContext = createContext<AdminSidebarContextType | undefined>(
  undefined
)

export const useAdminSidebar = (): AdminSidebarContextType => {
  const context = use(AdminSidebarContext)
  if (!context) {
    throw new Error('useAdminSidebar must be used within AdminSidebarProvider')
  }
  return context
}

interface AdminSidebarProviderProps {
  children: ReactNode
}

export const AdminSidebarProvider: React.FC<AdminSidebarProviderProps> = ({
  children,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false)

  const toggle = () => setIsCollapsed(!isCollapsed)
  const collapse = () => setIsCollapsed(true)
  const expand = () => setIsCollapsed(false)

  return (
    <AdminSidebarContext.Provider
      value={{ isCollapsed, toggle, collapse, expand }}
    >
      {children}
    </AdminSidebarContext.Provider>
  )
}
