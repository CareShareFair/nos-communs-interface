/**
 * Nos Communs (étude parcours, lot C2) : remplaçant vide de `crisp-sdk-web`, branché par
 * next.config.ts quand la construction n'a pas d'identifiant Crisp. Sans identifiant, le
 * service Crisp n'est jamais créé ; le vrai module était pourtant chargé sur chaque page.
 */
const rien = (): undefined => undefined

/**
 * Tout se laisse appeler et lire : `Crisp.configure(…)`, `Crisp.chat.open()`, mais aussi une
 * méthode qu'un futur code de Communo appellerait (`Crisp.load()`) ne font rien.
 * `isChatOpened()` répond `false`.
 */
const neutre: unknown = new Proxy(rien, {
  get: (_cible, cle) => (cle === 'isChatOpened' ? () => false : neutre),
})

export const Crisp = neutre as typeof import('crisp-sdk-web').Crisp

export default Crisp
