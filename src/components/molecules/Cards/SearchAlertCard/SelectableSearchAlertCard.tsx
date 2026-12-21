import React, { ReactNode } from 'react'

import { SearchAlertFragment } from '@/graphql/api/generated'

import { SelectableCard } from '../SelectableCard/SelectableCard'
import { SearchAlertCard } from './SearchAlertCard'

export interface SelectableSearchAlertCardProps {
  alert: SearchAlertFragment
  button: ReactNode
  onToggleAlert?: (id: string, enabled: boolean) => void
  toggling?: boolean
  isSelected: boolean
  isSelectionMode: boolean
  onSelectionChange: (alertId: string) => void
  onRegularClick?: () => void
}

export const SelectableSearchAlertCard: React.FC<
  SelectableSearchAlertCardProps
> = ({
  alert,
  button,
  onToggleAlert,
  toggling,
  isSelected,
  isSelectionMode,
  onSelectionChange,
  onRegularClick,
}) => {
  return (
    <SelectableCard
      id={alert.id}
      isSelected={isSelected}
      isSelectionMode={isSelectionMode}
      onSelectionChange={onSelectionChange}
      onRegularClick={onRegularClick}
    >
      <SearchAlertCard
        alert={alert}
        button={button}
        onToggleAlert={onToggleAlert}
        toggling={toggling}
      />
    </SelectableCard>
  )
}
