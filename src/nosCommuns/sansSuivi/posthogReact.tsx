/**
 * Nos Communs (étude parcours, lot C2) : remplaçant vide de `posthog-js/react`, branché par
 * next.config.ts quand la construction n'a pas de clé PostHog (voir ./posthog.ts).
 * Sans clé, le site ne rend déjà pas `PostHogProvider` et aucun drapeau n'est jamais chargé :
 * `useFeatureFlagEnabled` renvoie donc la valeur par défaut (sinon `undefined`), comme le vrai
 * hook quand les drapeaux ne sont pas chargés.
 */
import type { ReactNode } from 'react'

import { posthog } from './posthog'

export function PostHogProvider({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

export const usePostHog = () => posthog

export function useFeatureFlagEnabled(_drapeau: string): boolean | undefined
export function useFeatureFlagEnabled(
  _drapeau: string,
  defaut: boolean
): boolean
export function useFeatureFlagEnabled(
  _drapeau: string,
  defaut?: boolean
): boolean | undefined {
  return defaut
}
