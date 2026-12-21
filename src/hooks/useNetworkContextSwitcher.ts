import { useQuery } from '@apollo/client/react'
import { useEffect, useRef } from 'react'

import { NetworkContextSwitcherDocument } from '@/graphql/api/generated'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

/**
 * Ensures the active application context is the given network. Mirrors
 * {@link useCommunitySwitcher} for networks: needed on hub pages reached via a
 * deep link, where no dashboard effect has switched the context yet. A network
 * id is its IRI (`/networks/:slug`), matched against the stored `contextIri`.
 */
export const useNetworkContextSwitcher = (slug?: string) => {
  const { switchContext } = useSwitchContext()
  const hasSwitchedRef = useRef(false)

  const iri = slug ? generatePath(NetworksRoutes.IRI, { slug }) : undefined
  const { data } = useQuery(NetworkContextSwitcherDocument, {
    variables: { id: iri! },
    skip: !iri,
  })

  const network = data?.network

  useEffect(() => {
    if (!network?.id) return

    const contextIri =
      typeof window !== 'undefined' ? localStorage.getItem('contextIri') : null

    if (contextIri === network.id || hasSwitchedRef.current) return

    hasSwitchedRef.current = true
    if (typeof window !== 'undefined') {
      localStorage.setItem('switchingTo', network.name || '')
    }
    void switchContext(network.id, network.name || null).catch((error) => {
      console.error('Error switching context to network:', error)
      hasSwitchedRef.current = false
    })
  }, [network?.id, network?.name, switchContext])
}
