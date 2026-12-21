import { useFeatureFlagEnabled, usePostHog } from 'posthog-js/react'
import { useEffect, useState } from 'react'

import { isPostHogEnabled } from '@/config/posthog'
import { essaiNouvelleRecherche } from '@/nosCommuns/essaiNouvelleRecherche'

/**
 * PostHog flag gating the redesigned material search on `/pooling` (Epic COM-252): the URL
 * carries the whole search (query, context, scope, filters, view, page) and the page shows
 * explicit loading, error and empty states.
 *
 * Only signed-in members with a community see it: the anonymous, no-community and
 * pending-membership screens stay the same whatever the flag. Rolled out by tiers, then the
 * old `SearchView` is removed and this flag deleted (US-29).
 */
export const NEW_SEARCH_FEATURE_FLAG = 'new-search'

/**
 * Nos Communs : essai de la nouvelle recherche dans ce navigateur seulement (voir
 * essaiNouvelleRecherche). Lu dès le premier affichage : l'application ne s'affiche que dans
 * le navigateur (barrière `mounted` de ClientProviders, app/providers.tsx), le serveur
 * n'exécute jamais ce hook, donc pas d'écart d'hydratation ni d'écran de chargement en plus.
 */
function useEssaiNouvelleRecherche(): boolean {
  const [essai] = useState(essaiNouvelleRecherche)
  return essai
}

/**
 * Whether the new search page may be shown. Defaults to FALSE — `useFeatureFlagEnabled`
 * returns `undefined` while flags load, and the current search must stay the fallback.
 */
export function useNewSearchFeature(): boolean {
  const enabled = useFeatureFlagEnabled(NEW_SEARCH_FEATURE_FLAG) === true
  const essai = useEssaiNouvelleRecherche()
  return enabled || essai
}

/**
 * How long a member waits for the flag before falling back to the current search. PostHog
 * answers well within this on a normal load; past it (blocked, absent or slow PostHog) the
 * current page must not stay hidden behind a loader.
 */
export const NEW_SEARCH_FLAG_TIMEOUT_MS = 1500

type PostHogClient = ReturnType<typeof usePostHog>

/**
 * Whether PostHog has given its final answer already: disabled (no key or host, so flags never
 * load) or flags loaded. A flag still `undefined` then is absent from the payload (not created,
 * disabled or deleted) and will not come.
 */
const hasFlagAnswer = (posthog: PostHogClient | undefined): boolean =>
  !isPostHogEnabled || !!posthog?.featureFlags?.hasLoadedFlags

/**
 * Set once a member has waited for the flag in this page load (answer, failure or timeout):
 * later mounts of `/pooling` (each nav search, back and forth) must not wait again.
 */
let flagWaitOver = false

/**
 * Three-state variant for the `/pooling` switch: `undefined` while PostHog has not answered
 * yet, so the caller can wait instead of mounting the current search — which would run its
 * own query and emit its own telemetry — only to swap it out a moment later.
 *
 * The wait ends on the first of: the flag value, PostHog reporting its flags (loaded or failed
 * to), or `timeoutMs`; then a missing flag reads `false`. It happens at most once per page
 * load, and not at all when PostHog is disabled. A flag that loads later still wins.
 */
export function useNewSearchFeatureState(
  timeoutMs = NEW_SEARCH_FLAG_TIMEOUT_MS
): boolean | undefined {
  const posthog = usePostHog()
  const enabled = useFeatureFlagEnabled(NEW_SEARCH_FEATURE_FLAG)
  const [waitOver, setWaitOver] = useState(
    () => flagWaitOver || hasFlagAnswer(posthog)
  )
  const loading = enabled === undefined
  const essai = useEssaiNouvelleRecherche()

  useEffect(() => {
    if (!loading || waitOver) {
      flagWaitOver = true
      return
    }
    const settle = () => {
      flagWaitOver = true
      setWaitOver(true)
    }
    const timer = setTimeout(settle, timeoutMs)
    // Called once flags are loaded or have failed to load — the answer is final either way.
    const unsubscribe = posthog?.onFeatureFlags(settle)

    return () => {
      clearTimeout(timer)
      unsubscribe?.()
    }
  }, [loading, waitOver, timeoutMs, posthog])

  if (essai) {
    return true
  }

  if (!loading) {
    return enabled
  }

  return waitOver ? false : undefined
}
