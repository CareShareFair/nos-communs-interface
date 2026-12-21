/**
 * Nos Communs (étude parcours, lot D) : la page « Par où commencer ? » (/aide).
 *
 * Quelques questions simples (que voulez-vous faire ? avez-vous un compte ? avez-vous été
 * invité·e ?) mènent à une marche à suivre numérotée et aux questions fréquentes qui vont
 * avec. Ce fichier ne contient que la logique, sans affichage, pour être testé seul ; les
 * textes sont dans `nosCommuns.aide` des traductions.
 */
import {
  CommunitiesRoutes,
  PoolingRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'

/** Adresse de la page. */
export const PAGE_AIDE = '/aide'

export const OBJECTIFS = ['emprunter', 'preter', 'donner', 'rejoindre'] as const
export type Objectif = (typeof OBJECTIFS)[number]

export const OUI_NON = ['oui', 'non'] as const
export type OuiNon = (typeof OUI_NON)[number]

export type Question = 'objectif' | 'compte' | 'invitation'

export interface Reponses {
  objectif: Objectif | null
  compte: OuiNon | null
  invitation: OuiNon | null
}

export interface Etape {
  /** Clé des textes : `nosCommuns.aide.etapes.<cle>.{titre,texte,bouton}`. */
  cle: string
  /** Page ouverte par le bouton de l'étape, s'il y en a un. */
  lien?: string
}

export type EtatParcours =
  | { type: 'question'; question: Question; numero: number }
  | { type: 'sansInvitation' }
  | { type: 'marche'; objectif: Objectif; etapes: Etape[] }

const CONNEXION: Etape = { cle: 'connexion', lien: UserRoutes.Login }
const PAR_INVITATION: Etape[] = [
  { cle: 'ouvrirInvitation' },
  { cle: 'creerCompte' },
]

const ETAPES: Record<Objectif, Etape[]> = {
  emprunter: [
    { cle: 'chercher', lien: PoolingRoutes.Search },
    { cle: 'dates' },
    { cle: 'envoyer' },
    { cle: 'reponse', lien: PoolingRoutes.MyBookingRequests },
    { cle: 'recuperer' },
    { cle: 'rendre' },
  ],
  preter: [
    { cle: 'ajouter', lien: PoolingRoutes.New },
    { cle: 'partage' },
    { cle: 'communautes' },
    { cle: 'publier' },
    { cle: 'demandes' },
    { cle: 'remiseRetour' },
  ],
  donner: [
    { cle: 'ajouter', lien: PoolingRoutes.New },
    { cle: 'donOuVente' },
    { cle: 'communautesDon' },
    { cle: 'publier' },
    { cle: 'interesse' },
    { cle: 'marquer' },
  ],
  rejoindre: [
    { cle: 'accepterInvitation' },
    { cle: 'decouvrir', lien: CommunitiesRoutes.Discover },
    { cle: 'membre' },
  ],
}

/** Questions fréquentes (`nosCommuns.aide.faq.<cle>`), par objectif puis pour tous. */
export const FAQ: Record<Objectif | 'general', string[]> = {
  general: ['nom', 'adresse', 'gratuit', 'facultatif', 'contact'],
  emprunter: [
    'aucunObjet',
    'datesPrises',
    'autresConditions',
    'rendreTot',
    'abime',
  ],
  preter: ['invisible', 'refuser', 'pause', 'caution'],
  donner: ['vitrine', 'plusieurs', 'invisible'],
  rejoindre: ['pasInvite', 'lienExpire', 'aucunObjet'],
}

/**
 * Où en est la personne : la prochaine question à poser, ou la marche à suivre. Une personne
 * connectée n'a que la première question.
 */
export function etatParcours(
  reponses: Reponses,
  connecte: boolean
): EtatParcours {
  const { objectif, compte, invitation } = reponses
  if (!objectif) return { type: 'question', question: 'objectif', numero: 1 }

  if (connecte) return { type: 'marche', objectif, etapes: ETAPES[objectif] }

  if (!compte) return { type: 'question', question: 'compte', numero: 2 }
  if (compte === 'oui') {
    return {
      type: 'marche',
      objectif,
      etapes: [CONNEXION, ...ETAPES[objectif]],
    }
  }

  if (!invitation)
    return { type: 'question', question: 'invitation', numero: 3 }
  if (invitation === 'non') return { type: 'sansInvitation' }

  // Le lien d'invitation fait déjà entrer dans la communauté : pas besoin d'en chercher une.
  const suite =
    objectif === 'rejoindre' ? [{ cle: 'membre' }] : ETAPES[objectif]
  return { type: 'marche', objectif, etapes: [...PAR_INVITATION, ...suite] }
}

/** Retire la dernière réponse donnée : « Revenir à la question précédente ». */
export function sansDerniereReponse(reponses: Reponses): Reponses {
  if (reponses.invitation) return { ...reponses, invitation: null }
  if (reponses.compte) return { ...reponses, compte: null }
  return { objectif: null, compte: null, invitation: null }
}
