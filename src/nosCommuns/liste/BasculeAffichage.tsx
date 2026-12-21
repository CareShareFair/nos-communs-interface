import { HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import { FaRegAddressCard, FaTable } from 'react-icons/fa'
import { LuList } from 'react-icons/lu'

import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tooltip } from '@/components/ui/tooltip'
import { ViewMode } from '@/hooks/useViewMode'

type Mode = ViewMode.List | ViewMode.Card | ViewMode.Table

const ICONES: Record<Mode, IconType> = {
  [ViewMode.List]: LuList,
  [ViewMode.Card]: FaRegAddressCard,
  [ViewMode.Table]: FaTable,
}

type Props<T extends Mode> = {
  viewMode: T
  onClick: (mode: T) => void
  /** Les modes proposés, dans l'ordre ; la liste en premier. */
  modes?: T[]
}

/**
 * Nos Communs (17 décembre 2026) : liste, cartes ou tableau, chacun son bouton (l'ancien bouton
 * passait au mode suivant à chaque clic). Masqué sur téléphone, qui affiche toujours la liste.
 */
export const BasculeAffichage = <T extends Mode>({
  viewMode,
  onClick,
  modes = [ViewMode.List, ViewMode.Card, ViewMode.Table] as T[],
}: Props<T>) => {
  const { t } = useTranslation()

  return (
    <SegmentedControl
      hideBelow="md"
      size="sm"
      aria-label={t('nosCommuns.affichage.label')}
      value={viewMode}
      onValueChange={(e) => {
        if (e.value && modes.includes(e.value as T)) {
          onClick(e.value as T)
        }
      }}
      items={modes.map((mode) => {
        const Icone: IconType = ICONES[mode]
        return {
          value: mode,
          label: (
            <Tooltip content={t(`nosCommuns.affichage.${mode}`)}>
              <HStack gap={1.5} as="span">
                <Icone aria-hidden />
                <span>{t(`nosCommuns.affichage.${mode}`)}</span>
              </HStack>
            </Tooltip>
          ),
        }
      })}
    />
  )
}
