import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

type HubWideLayoutContextValue = {
  wide: boolean
  setWide: (wide: boolean) => void
}

/**
 * Lets a workspace page (the contract template editor) ask the hub chrome for the whole width:
 * no max-width container and no space identity header, the breadcrumb stays.
 */
const HubWideLayoutContext = createContext<HubWideLayoutContextValue | null>(
  null
)

export const HubWideLayoutProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [wide, setWide] = useState(false)
  const value = useMemo(() => ({ wide, setWide }), [wide])

  return (
    <HubWideLayoutContext.Provider value={value}>
      {children}
    </HubWideLayoutContext.Provider>
  )
}

/** Whether the current page asked for the whole width. */
export const useIsHubWide = () =>
  useContext(HubWideLayoutContext)?.wide ?? false

/** Asks for the whole width while the calling page is mounted. Null-safe outside the hub. */
export const useHubWideLayout = () => {
  const setWide = useContext(HubWideLayoutContext)?.setWide

  useEffect(() => {
    if (!setWide) return
    setWide(true)

    return () => setWide(false)
  }, [setWide])
}
