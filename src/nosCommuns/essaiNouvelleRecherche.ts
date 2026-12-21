/**
 * Nos Communs (étude parcours, 14 déc. 2026) : essai de la nouvelle recherche en liste
 * sans PostHog (désactivé chez nous, pas d'outil d'analyse tiers).
 *
 * L'essai est réservé au navigateur qui le demande : ouvrir une adresse du site avec
 * `?essai-recherche=1` l'active pour ce navigateur (mémorisé), `?essai-recherche=0`
 * l'arrête. Les autres voisins gardent la recherche habituelle.
 */
export const CLE_ESSAI_RECHERCHE = 'nos-communs-essai-recherche'
const PARAMETRE = 'essai-recherche'

export function essaiNouvelleRecherche(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const url = new URL(window.location.href)
    const valeur = url.searchParams.get(PARAMETRE)
    if (valeur === '1') window.localStorage.setItem(CLE_ESSAI_RECHERCHE, '1')
    if (valeur === '0') window.localStorage.removeItem(CLE_ESSAI_RECHERCHE)
    if (valeur !== null) {
      // Retirer le paramètre de l'adresse : un lien partagé ne doit pas allumer l'essai
      // chez quelqu'un d'autre.
      url.searchParams.delete(PARAMETRE)
      window.history.replaceState(window.history.state, '', url.toString())
    }
    return window.localStorage.getItem(CLE_ESSAI_RECHERCHE) === '1'
  } catch {
    // Stockage refusé (navigation privée stricte) : pas d'essai.
    return false
  }
}
