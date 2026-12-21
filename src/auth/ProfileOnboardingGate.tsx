'use client'

import { useEffect, useState } from 'react'

import { useAuth } from '@/auth/useAuth'
import { useProfileActivation } from '@/auth/useProfileActivation'
import { ProfileOnboardingDialog } from '@/components/views/accountManagement/profileOnboarding/ProfileOnboardingDialog'
import { useMesDemandes } from '@/nosCommuns/bienDemarrer/mesDemandes'
import { useLocation } from '@/routing'

/** Routes that own their own auth/registration UI and must never be overlaid. */
const EXCLUDED_PREFIXES = [
  '/register',
  '/login',
  '/logout',
  '/auth',
  '/forgot-password',
]

/**
 * Global gate (mounted once in the authenticated app shell): forces the
 * non-closeable profile-onboarding dialog for a freshly registered user who has
 * no activated profile yet and has not skipped. Because such a user has zero
 * memberships, it never collides with the context-switch dialog (which targets
 * users who already belong to another context).
 */
export const ProfileOnboardingGate = () => {
  const { shouldShowOnboarding } = useProfileActivation()
  const auth = useAuth()
  const location = useLocation()
  // Nos Communs (14 déc. 2026) : le compte chargé ne compte que les adhésions acceptées.
  // Une demande en attente ou une invitation reçue doit pourtant libérer la bienvenue
  // obligatoire (autre appareil, retour plus tard), et la page des invitations
  // (« Mes communautés ») ne doit jamais être recouverte.
  const { demandes, pret } = useMesDemandes({ actif: shouldShowOnboarding })
  const demandeEnCours = demandes.some(
    (demande) => demande.statut === 'pending' || demande.statut === 'invited'
  )
  const surMesCommunautes = location.pathname.startsWith('/my/communities')

  const onExcludedRoute = EXCLUDED_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  )

  // The terms-of-use dialog comes first (see `TermsAcceptanceGate`): two forced dialogs
  // stacked on each other would hide the one that has to be answered.
  const termsPending = auth.user?.termsAcceptanceRequired === true

  // Une fois ouverte, la fenêtre reste jusqu'à « Terminer » / « Passer » : la demande
  // envoyée depuis la fenêtre elle-même ne doit pas la fermer d'un coup.
  const [ouverte, setOuverte] = useState(false)
  const aOuvrir =
    !onExcludedRoute &&
    shouldShowOnboarding &&
    !termsPending &&
    (ouverte || (pret && !demandeEnCours && !surMesCommunautes))
  useEffect(() => {
    if (aOuvrir && !ouverte) {
      setOuverte(true)
    }
  }, [aOuvrir, ouverte])

  if (!aOuvrir) {
    return null
  }

  return <ProfileOnboardingDialog closable={false} />
}
