/**
 * Nos Communs (étude parcours, lot C2) : remplaçant vide de `posthog-js`, branché par
 * next.config.ts (`turbopack.resolveAlias`) quand la construction n'a pas de clé PostHog.
 * Le vrai module pesait ~120 Ko compressés sur chaque page alors qu'il ne s'allume jamais
 * sans clé. Ce remplaçant reste « jamais chargé » (`__loaded: false`, ce que le code teste
 * avant chaque appel) et toute autre méthode appelée ne fait rien et renvoie `undefined`.
 * Les tests (vitest) n'utilisent pas cet alias : ils gardent le vrai module.
 */
const rien = (): undefined => undefined

const base: Record<string | symbol, unknown> = {
  __loaded: false,
  featureFlags: undefined,
  getGroups: () => ({}),
  get_distinct_id: () => '',
}

export const posthog = new Proxy(base, {
  get: (cible, cle) => (cle in cible ? cible[cle] : rien),
}) as unknown as typeof import('posthog-js').posthog

export default posthog
