import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

export type HubCrumb = {
  label: string
  /** Absent on the last crumb: the page itself. */
  to?: string
}

type HubBreadcrumbExtraContextValue = {
  extra: HubCrumb[]
  setExtra: (crumbs: HubCrumb[]) => void
}

/**
 * Lets a page EXTEND the hub breadcrumb beyond the nav-derived "Group › Section":
 * deep screens (an endpoint sheet, its journal, one delivery…) publish their trail
 * here and HubBreadcrumb renders it after the active section. Without this, every
 * page under a section reads as the same place.
 */
const HubBreadcrumbExtraContext =
  createContext<HubBreadcrumbExtraContextValue | null>(null)

export const HubBreadcrumbExtraProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [extra, setExtra] = useState<HubCrumb[]>([])
  const value = useMemo(() => ({ extra, setExtra }), [extra])

  return (
    <HubBreadcrumbExtraContext.Provider value={value}>
      {children}
    </HubBreadcrumbExtraContext.Provider>
  )
}

/** Null-safe: pages render outside a provider in stories and tests. */
export const useHubBreadcrumbExtra = () => useContext(HubBreadcrumbExtraContext)

/** Publishes the page's trail on mount and clears it on unmount. */
export const useHubCrumbs = (crumbs: HubCrumb[] | undefined) => {
  const context = useHubBreadcrumbExtra()
  const setExtra = context?.setExtra
  // Serialized: the caller builds the array inline on every render.
  const serialized = JSON.stringify(crumbs ?? [])

  useEffect(() => {
    if (!setExtra) return
    setExtra(JSON.parse(serialized) as HubCrumb[])

    return () => setExtra([])
  }, [serialized, setExtra])
}
