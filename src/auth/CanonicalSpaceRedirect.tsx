'use client'

import { useEffect, useRef } from 'react'

import { useBranding } from '@/contexts/BrandingContext'

import { canonicalRedirectTarget } from './canonicalSpaceRedirect'
import { crossWithSession } from './sessionHandoff'
import { useAuth } from './useAuth'

/**
 * Hands a visitor on the conventional subdomain over to the space's own domain, once it serves.
 *
 * Waits for the session to settle first: a page that itself arrived through a handoff is still
 * redeeming its key, and leaving before that would cross without the session it was just given.
 * Replaces rather than pushes, so Back does not lead to an address the space has left.
 */
export const CanonicalSpaceRedirect = () => {
  const canonicalUrl = useBranding()?.canonicalUrl ?? null
  const { loading } = useAuth()
  const leaving = useRef(false)

  useEffect(() => {
    if (loading || leaving.current) return

    const target = canonicalRedirectTarget(canonicalUrl, window.location)
    if (!target) return

    leaving.current = true
    void crossWithSession(target, { replace: true })
  }, [loading, canonicalUrl])

  return null
}
