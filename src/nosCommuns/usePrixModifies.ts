import { useEffect, useRef, useState } from 'react'

import { usePeriodConfigStore } from '@/stores/pooling/periodConfigStore'

/*
 * Nos Communs (14 décembre 2026), étude parcours, lot B : les prix, durées, délais et le
 * partage avec les communautés vivent dans `periodConfigStore`, hors du formulaire ; les modifier
 * ne le marque pas « modifié ». On compare l'état courant (`toApiInput()`) à une copie prise une
 * fois le chargement terminé : vrai dès qu'ils diffèrent. La copie attend un court instant après
 * l'initialisation, le temps que les écritures de chargement se terminent.
 */
const DELAI_COPIE_MS = 400

/** Appelé après un enregistrement réussi : l'état courant devient la nouvelle référence. */
const ecouteurs = new Set<() => void>()
export const marquerPrixEnregistres = (): void => {
  ecouteurs.forEach((ecouteur) => ecouteur())
}

const empreinte = (): string => {
  try {
    return JSON.stringify(usePeriodConfigStore.getState().toApiInput())
  } catch {
    return ''
  }
}

export const usePrixModifies = (objetId: string): boolean => {
  const initialise = usePeriodConfigStore((state) => state.initialized)
  const reference = useRef<string | null>(null)
  const [modifies, setModifies] = useState(false)

  useEffect(() => {
    reference.current = null
    setModifies(false)
    if (!initialise) return
    const minuterie = setTimeout(() => {
      reference.current = empreinte()
    }, DELAI_COPIE_MS)
    const desabonner = usePeriodConfigStore.subscribe(() => {
      if (reference.current === null) return
      setModifies(empreinte() !== reference.current)
    })
    const apresEnregistrement = () => {
      reference.current = empreinte()
      setModifies(false)
    }
    ecouteurs.add(apresEnregistrement)
    return () => {
      clearTimeout(minuterie)
      desabonner()
      ecouteurs.delete(apresEnregistrement)
    }
  }, [initialise, objetId])

  return modifies
}
