/**
 * Nos Communs (14 déc. 2026, « première expérience ») : état de la carte « Bien démarrer »
 * affichée en haut de l'accueil d'un nouvel inscrit.
 *
 * Fonction pure, testée à part : elle ne lit que les adhésions (déjà chargées) et deux
 * repères gardés dans le navigateur (carte vue avant d'être membre, carte masquée).
 */

export type StatutDemande = 'pending' | 'invited' | 'rejected'

export type CommunauteResumee = {
  id: string
  slug: string
  name: string
  city?: string | null
  logo?: { id: string; contentUrl?: string | null } | null
}

export type Demande = {
  id: string
  statut: StatutDemande
  communaute: CommunauteResumee
  /** Date de la demande (ou de la dernière mise à jour), au format ISO. */
  date?: string | null
}

export type EtatBienDemarrer =
  /** Aucune demande : proposer des communautés. */
  | { etape: 'rejoindre' }
  /** Une invitation attend la réponse de la personne. */
  | { etape: 'invitation'; invitations: Demande[] }
  /** Au moins une demande attend la réponse d'un responsable. */
  | { etape: 'attente'; demandes: Demande[] }
  /** Seulement des demandes refusées : le dire, et proposer d'autres communautés. */
  | { etape: 'refusee'; refusees: Demande[] }
  /** Membre depuis peu : premiers pas (voir les objets, en ajouter un). */
  | { etape: 'bienvenue'; communaute: CommunauteResumee }

export type EntreeBienDemarrer = {
  /** Membre d'au moins une communauté (adhésion « ok »). */
  communauteActive: CommunauteResumee | null
  demandes: Demande[]
  /** La carte a déjà été montrée à ce compte avant qu'il soit membre. */
  vueAvantAdhesion: boolean
  /** La personne a touché « Masquer ». */
  masquee: boolean
}

/** Renvoie l'état à afficher, ou null quand la carte n'a rien à dire. */
export function etatBienDemarrer({
  communauteActive,
  demandes,
  vueAvantAdhesion,
  masquee,
}: EntreeBienDemarrer): EtatBienDemarrer | null {
  if (communauteActive) {
    // Seul un compte qui a vu la carte avant son adhésion voit la suite : un membre
    // ancien ne la voit jamais apparaître.
    return vueAvantAdhesion && !masquee
      ? { etape: 'bienvenue', communaute: communauteActive }
      : null
  }

  const invitations = demandes.filter((d) => d.statut === 'invited')
  if (invitations.length > 0) {
    return { etape: 'invitation', invitations }
  }
  const enAttente = demandes.filter((d) => d.statut === 'pending')
  if (enAttente.length > 0) {
    return { etape: 'attente', demandes: enAttente }
  }
  const refusees = demandes.filter((d) => d.statut === 'rejected')
  if (refusees.length > 0) {
    return { etape: 'refusee', refusees }
  }
  return { etape: 'rejoindre' }
}

const CLE_VUE = 'nosCommuns.bienDemarrer.vue.'
const CLE_MASQUEE = 'nosCommuns.bienDemarrer.masquee.'

const lire = (cle: string): boolean => {
  try {
    return window.localStorage.getItem(cle) === '1'
  } catch {
    return false
  }
}

const ecrire = (cle: string) => {
  try {
    window.localStorage.setItem(cle, '1')
  } catch {
    // Navigation privée stricte : sans mémoire, la carte se comporte comme neuve.
  }
}

export const repereVue = (userId: string) => lire(CLE_VUE + userId)
export const noterVue = (userId: string) => ecrire(CLE_VUE + userId)
export const repereMasquee = (userId: string) => lire(CLE_MASQUEE + userId)
export const noterMasquee = (userId: string) => ecrire(CLE_MASQUEE + userId)
