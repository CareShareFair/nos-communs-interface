import type { FieldValues, UseFormReturn } from 'react-hook-form'

/*
 * Nos Communs (14 décembre 2026), étude parcours, lot B : l'assistant de modification d'un objet
 * remonte le formulaire à chaque étape (« Suivant », « Précédent », pastilles). Seuls les
 * exemplaires et variantes survivaient au changement d'étape ; le nom, la description ou la
 * caution saisis repartaient de la dernière version enregistrée, sans prévenir. Avant chaque
 * changement d'étape, les champs modifiés sont gardés dans l'onglet (sessionStorage), puis
 * repris, toujours marqués « modifiés », à l'étape suivante. Ils sont effacés à l'enregistrement
 * et quand la personne choisit de quitter sans enregistrer ; ils expirent après une minute.
 */

const PREFIXE = 'nos-communs-brouillon-objet:'
/*
 * Repris seulement juste après un changement d'étape (moins d'une minute) : un brouillon plus
 * ancien vient d'une sortie sans passer par « Quitter sans enregistrer » (bouton précédent du
 * navigateur…) ; le reprendre en silence ferait enregistrer des changements abandonnés.
 */
const DUREE_MAX_MS = 60 * 1000

/**
 * Gardés à part par Communo (exemplaires, variantes), fixes, ou recopiés depuis les prix
 * (`periodConfigStore`, rechargé à chaque étape : ces valeurs ne doivent pas le contredire).
 */
const CHAMPS_EXCLUS = new Set([
  'id',
  'instancesDraft',
  'variantAxes',
  'variantStock',
  'price',
  'minDuration',
  'maxDuration',
  'minDurationUnit',
  'maxDurationUnit',
])

type Brouillon = { enregistreLe: number; valeurs: Record<string, unknown> }

const cle = (objetId: string) => `${PREFIXE}${objetId}`

const stockage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

export const garderBrouillon = <T extends FieldValues>(
  objetId: string,
  methods: UseFormReturn<T>,
  champsModifies: Partial<Record<string, unknown>>,
  maintenant: number = Date.now()
): void => {
  const s = stockage()
  if (!s) return
  const valeurs: Record<string, unknown> = {}
  for (const champ of Object.keys(champsModifies)) {
    if (CHAMPS_EXCLUS.has(champ)) continue
    valeurs[champ] = methods.getValues(champ as never)
  }
  try {
    if (Object.keys(valeurs).length === 0) {
      s.removeItem(cle(objetId))
      return
    }
    const brouillon: Brouillon = { enregistreLe: maintenant, valeurs }
    s.setItem(cle(objetId), JSON.stringify(brouillon))
  } catch {
    // Stockage plein ou refusé : le changement d'étape se fait quand même.
  }
}

/** Reprend les champs gardés ; renvoie leur nombre. */
export const reprendreBrouillon = <T extends FieldValues>(
  objetId: string,
  methods: UseFormReturn<T>,
  maintenant: number = Date.now()
): number => {
  const s = stockage()
  if (!s) return 0
  let brouillon: Brouillon | null = null
  try {
    brouillon = JSON.parse(s.getItem(cle(objetId)) ?? 'null') as Brouillon
  } catch {
    brouillon = null
  }
  if (!brouillon || typeof brouillon.valeurs !== 'object') return 0
  if (maintenant - brouillon.enregistreLe > DUREE_MAX_MS) {
    effacerBrouillon(objetId)
    return 0
  }
  const champs = Object.keys(brouillon.valeurs).filter(
    (champ) => !CHAMPS_EXCLUS.has(champ)
  )
  for (const champ of champs) {
    methods.setValue(champ as never, brouillon.valeurs[champ] as never, {
      shouldDirty: true,
    })
  }
  return champs.length
}

export const effacerBrouillon = (objetId: string): void => {
  try {
    stockage()?.removeItem(cle(objetId))
  } catch {
    // Rien à faire.
  }
}
