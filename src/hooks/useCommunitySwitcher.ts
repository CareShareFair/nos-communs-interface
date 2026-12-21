import { useEffect, useRef } from 'react'

import { useCircle } from '@/contexts/Circles/CommunityContext'
import { useSwitchContext } from '@/hooks/useSwitchContext'

/** Circle IRI (`/circles/:slug`) from whatever shape the query returned, or null. */
const resolveCircleContextIri = (circle?: any): string | null => {
  if (!circle) return null
  if (typeof circle.id === 'string' && circle.id.startsWith('/circles/')) {
    return circle.id
  }
  return circle.slug ? `/circles/${circle.slug}` : null
}

/**
 * Sets the community in context and aligns the application context with it — the community
 * space is reachable by deep link, where nothing else has switched the context yet.
 *
 * Alignment is keyed on the circle's IRI, never on the object identity, and each identity is
 * only ever aligned ONCE. That is not a micro-optimisation: switching context clears the Apollo
 * store and refetches every active query, so the circle arrives as a brand new object right
 * after the user picked another context. Re-evaluating then would see "URL says this community,
 * context says the network" and switch straight back, trapping the user on the page they were
 * trying to leave. (The network twin, {@link useNetworkContextSwitcher}, avoids this by
 * depending on `network.id` — a string.)
 */
export const useCommunitySwitcher = (circle?: any) => {
  const { switchContext } = useSwitchContext()
  const { setCommunity } = useCircle()
  const alignedIriRef = useRef<string | null>(null)

  const targetIri = resolveCircleContextIri(circle)
  const circleName: string | null = circle?.name ?? null

  // Kept separate from the alignment below: the context data must follow every refetch, the
  // alignment must not.
  useEffect(() => {
    if (!circle) return
    setCommunity(circle)
  }, [circle, setCommunity])

  useEffect(() => {
    if (!targetIri || alignedIriRef.current === targetIri) {
      return
    }

    const contextIri =
      typeof window !== 'undefined' ? localStorage.getItem('contextIri') : null

    // Marked before the async work: a second render must not queue a second switch.
    alignedIriRef.current = targetIri

    if (contextIri === targetIri) {
      return
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('switchingTo', circleName || '')
    }

    // Awaited inside an IIFE rather than chained: callers (and tests) may hand over a
    // switchContext that does not return a promise.
    void (async () => {
      try {
        await switchContext(targetIri, circleName)
      } catch (error) {
        // Let a later render retry: the context is still out of sync with the URL.
        console.error('Error switching context to community:', error)
        alignedIriRef.current = null
      }
    })()
  }, [targetIri, circleName, switchContext])
}
