import { useApolloClient } from '@apollo/client/react'
import { createSerializer, parseAsString, useQueryStates } from 'nuqs'
import { useEffect } from 'react'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { useContext } from '@/hooks/useContext'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import { useNavigate } from '@/routing'
import {
  resolveTargetContextIri,
  scopeRequiresContextSwitch,
} from '@/utils/notificationScope'
import { getRedirectConfig } from '@/utils/resourceRedirector'

/** Appends `?invitationId=…` (when present) to a redirect target path. */
const serializeRedirectTarget = createSerializer({
  invitationId: parseAsString,
})

/**
 * RedirectView handles unified redirects from notifications (especially emails).
 * It reads IRI and action from query parameters, determines the target route,
 * handles context switching if needed, and redirects to the final destination.
 *
 * URL format: /redirect?iri=/material_bookings/123&action=view
 * Network join review: /redirect?iri=/circles/slug&action=networks&invitationId=/network_circle_join_requests/uuid
 */
export function RedirectView() {
  const [{ iri, action, invitationId, scopeType, scopeIri }] = useQueryStates({
    iri: parseAsString,
    action: parseAsString.withDefault('view'),
    invitationId: parseAsString,
    scopeType: parseAsString,
    scopeIri: parseAsString,
  })
  const navigate = useNavigate()
  const client = useApolloClient()
  const { switchContext } = useSwitchContext()
  const { contextIri } = useContext()

  useEffect(() => {
    let cancelled = false

    const redirectConfig = getRedirectConfig(iri || '', action, contextIri)

    if (!redirectConfig) {
      // Invalid redirect - unknown resource type
      console.error('[RedirectView] Invalid redirect config for IRI:', iri)
      navigate('/', { replace: true })
      return
    }

    const performRedirect = async () => {
      const goToTarget = () => {
        if (cancelled) {
          return
        }
        const target = serializeRedirectTarget(redirectConfig.route, {
          invitationId:
            action === 'networks' && invitationId ? invitationId : null,
        })
        navigate(target, { replace: true })
      }

      try {
        // Context switch: when the notification carries an explicit scope, it drives the
        // target context deterministically. Otherwise fall back to the legacy heuristic
        // (older emails / pre-migration notifications without a scope).
        if (scopeType) {
          const scope = { scopeType, scopeIri }
          if (scopeRequiresContextSwitch(scope, contextIri)) {
            await switchContext(resolveTargetContextIri(scope), null)
          }
        } else if (
          redirectConfig.requiresContextSwitch &&
          redirectConfig.contextIri
        ) {
          const isAlreadyInContext = contextIri === redirectConfig.contextIri
          if (!isAlreadyInContext) {
            await switchContext(redirectConfig.contextIri, null)
          }
        }

        if (cancelled) {
          return
        }

        // Refetch queries if needed (e.g., for material bookings)
        if (redirectConfig.refetchQueries && iri) {
          await redirectConfig.refetchQueries(client, iri)
        }

        if (cancelled) {
          return
        }

        goToTarget()
      } catch (error) {
        if (cancelled) {
          return
        }
        console.error('[RedirectView] Error during redirect:', error)
        goToTarget()
      }
    }

    void performRedirect()

    return () => {
      cancelled = true
    }
  }, [
    iri,
    action,
    invitationId,
    scopeType,
    scopeIri,
    navigate,
    client,
    switchContext,
    contextIri,
  ])

  // Show loader while processing redirect
  return <FullScreenLoader />
}
