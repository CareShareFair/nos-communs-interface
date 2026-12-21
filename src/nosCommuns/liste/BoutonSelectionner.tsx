import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuListChecks } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

/**
 * Nos Communs (17 décembre 2026) : les cases à cocher d'une liste n'apparaissent qu'après
 * « Sélectionner », comme dans la galerie photo d'un téléphone ; « Terminé » les retire et vide
 * la sélection.
 */
export const useModeSelection = (
  viderSelection: () => void,
  /** L'affichage en cours : en changer vide la sélection et retire les cases. */
  affichage?: string
) => {
  const [actif, setActif] = useState(false)
  const vider = useRef(viderSelection)
  vider.current = viderSelection
  useEffect(() => {
    vider.current()
    setActif(false)
  }, [affichage])
  const basculer = () => {
    if (actif) {
      viderSelection()
    }
    setActif(!actif)
  }
  return { actif, basculer }
}

export const BoutonSelectionner = ({
  actif,
  onClick,
  aide,
}: {
  actif: boolean
  onClick: () => void
  /** Ce que la sélection permet, lu par les lecteurs d'écran. */
  aide?: string
}) => {
  const { t } = useTranslation()
  return (
    <Button
      size="sm"
      variant={actif ? 'solid' : 'outline'}
      colorPalette={actif ? 'brand' : 'gray'}
      aria-pressed={actif}
      aria-description={aide}
      onClick={onClick}
    >
      <LuListChecks aria-hidden />
      {actif
        ? t('nosCommuns.selection.terminer')
        : t('nosCommuns.selection.selectionner')}
    </Button>
  )
}
