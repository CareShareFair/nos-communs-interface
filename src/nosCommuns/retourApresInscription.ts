/**
 * Nos Communs : retour vers la page d'origine après l'inscription.
 *
 * Une personne qui ouvre la fiche d'un objet sans compte passe par la connexion
 * (`/login?from=/pooling/...`), puis par « Créer un compte » (`/register?from=...`).
 * Sans ce correctif, la fin de l'inscription menait toujours à la recherche et
 * l'objet était perdu. On lit donc `from`, on le nettoie avec la même garde que
 * la connexion (`sanitizeReturnUrl` : chemin interne seulement, pas de lien vers
 * un autre site), plus une liste blanche `/pooling/…`, et on y retourne ; sinon, l’accueil (voir plus bas).
 *
 * Lot D (étude parcours) : le lien d'invitation d'une communauté
 * (`/my/communities?invitation=<jeton>`, voir InvitationFormDialog) suit le même chemin ;
 * il était perdu à la fin de l'inscription et la personne invitée ne voyait jamais
 * l'invitation. Il est donc aussi autorisé, avec ce seul paramètre.
 *
 * Première expérience (14 déc. 2026) : sans page d'origine, l'accueil (`/`) et sa carte
 * « Bien démarrer » remplacent la recherche, qui n'avait rien à montrer à un nouvel inscrit.
 */
import { useQueryState } from 'nuqs'

import { sanitizeReturnUrl } from '@/auth/ssoRedirect'
import { loginRedirectFrom } from '@/components/molecules/Form/AccountManagement/Login/loginRedirect'

const ACCUEIL = '/'
const CHEMIN_AUTORISE = /^\/pooling\/[^/]/
const INVITATION_COMMUNAUTE = /^\/my\/communities\?invitation=[\w-]+$/

export function destinationApresInscription(from: string | null): string {
  const cible = sanitizeReturnUrl(loginRedirectFrom(from))
  // Liste blanche : seulement une page du prêt (fiche d'un objet, recherche…), jamais
  // la déconnexion ni l'inscription. Aucun caractère de contrôle ni espace : un
  // navigateur retire les tabulations d'une adresse, « /\t/autre-site » deviendrait
  // « //autre-site », c'est-à-dire un autre site.
  if (
    !cible ||
    !(CHEMIN_AUTORISE.test(cible) || INVITATION_COMMUNAUTE.test(cible)) ||
    cible.includes('..') ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f\s\\]/.test(cible)
  ) {
    return ACCUEIL
  }
  return cible
}

export function useDestinationApresInscription(): string {
  const [from] = useQueryState('from')
  return destinationApresInscription(from)
}
