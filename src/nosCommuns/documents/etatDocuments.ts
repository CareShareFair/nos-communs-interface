/**
 * Nos Communs (15 décembre 2026) : l'état des documents d'un prêt (contrat à signer,
 * récapitulatif), tel que l'API le calcule pour la personne connectée
 * (`MaterialBooking.nosCommunsDocuments`, une chaîne JSON).
 */

export type NiveauExigence = 'network' | 'community' | 'member'

export type Exigence = {
  required: boolean
  level: NiveauExigence | null
  name: string | null
}

export type SignatureDonnee = { name: string; signedAt: string | null } | null

export type EtatDocuments = {
  requirements: { contract: Exigence; recap: Exigence }
  contract: {
    createdAt: string | null
    outdated: boolean
    owner: SignatureDonnee
    borrower: SignatureDonnee
    fullySigned: boolean
    proofReady: boolean
  } | null
  recap: { createdAt: string | null } | null
  viewer: {
    side: 'owner' | 'borrower' | null
    canCreateContract: boolean
    canCreateRecap: boolean
    canSign: boolean
    needsEmailCode: boolean
    missingAddress: boolean
    otherPartyMissingAddress: boolean
  }
  /** « pret », « don » ou « vente ». */
  kind: 'pret' | 'don' | 'vente'
  blocksHandover: boolean
}

export function lireEtatDocuments(
  brut: string | null | undefined
): EtatDocuments | null {
  if (!brut) return null
  try {
    const etat = JSON.parse(brut) as EtatDocuments
    return etat && typeof etat === 'object' && etat.viewer ? etat : null
  } catch {
    return null
  }
}

/** La phrase qui dit qui demande le document, ou null quand rien n'est exigé. */
export function phraseExigence(
  exigence: Exigence,
  document: 'contrat' | 'recapitulatif'
): { cle: string; nom: string | null } | null {
  if (!exigence.required) return null
  const niveau = exigence.level ?? 'member'
  return {
    cle: `nosCommuns.documents.exigence.${document}.${niveau}`,
    nom: exigence.name,
  }
}

/** Les codes d'erreur de l'API qui ont leur propre explication. */
export const ERREURS_CONNUES = [
  'BOOKING_DOCUMENT_ADDRESS_MISSING_SELF',
  'BOOKING_DOCUMENT_ADDRESS_MISSING_OTHER',
  'BOOKING_DOCUMENT_GENERATION_FAILED',
  'BOOKING_DOCUMENT_BAD_STATUS',
  'BOOKING_CONTRACT_OUTDATED',
  'BOOKING_CONTRACT_ALREADY_SIGNED',
  'BOOKING_CONTRACT_SIGNED_KEPT',
  'SIGNATURE_CODE_REQUIRED',
  'SIGNATURE_CODE_INVALID',
  'SIGNATURE_CODE_EXPIRED',
  'SIGNATURE_CODE_TOO_SOON',
  'SIGNATURE_CODE_TOO_MANY',
  'SIGNATURE_NO_EMAIL',
] as const

export function codeErreur(erreur: unknown): string {
  const message = String(
    (erreur as { message?: string } | null)?.message ?? ''
  )
  return ERREURS_CONNUES.find((code) => message.includes(code)) ?? 'autre'
}
