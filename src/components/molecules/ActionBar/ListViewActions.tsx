import { ReactNode } from 'react'

import { ToggleViewMode } from '@/components/atoms/Button/ToggleViewMode'
import { ToggleViewTableAndCardMode } from '@/components/atoms/Button/ToggleViewTableAndCardMode'
import { ViewMode } from '@/hooks/useViewMode'
import { BaseAction } from '@/stores/listViewStore'

interface ListViewActionsProps {
  actions: BaseAction[]
  viewMode: ViewMode.Table | ViewMode.Card | ViewMode.Grid | ViewMode.Map
  onViewModeChange: (
    mode: ViewMode.Table | ViewMode.Card | ViewMode.Grid | ViewMode.Map
  ) => void
  availableViewModes: (
    | ViewMode.Table
    | ViewMode.Card
    | ViewMode.Grid
    | ViewMode.Map
  )[]
  visibleActions: Set<string>
}

export const ListViewActions = ({
  actions,
  viewMode,
  onViewModeChange,
  availableViewModes,
  visibleActions,
}: ListViewActionsProps) => {
  const filteredActions = actions.filter((action) =>
    visibleActions.has(action.key)
  )

  return (
    <>
      {filteredActions.map((action) => {
        if (action.key === 'toggleViewMode') {
          if (
            availableViewModes.length === 2 &&
            availableViewModes.includes(ViewMode.Table) &&
            availableViewModes.includes(ViewMode.Card) &&
            (viewMode === ViewMode.Table || viewMode === ViewMode.Card)
          ) {
            return (
              <ToggleViewTableAndCardMode
                key={action.key}
                viewMode={viewMode}
                onClick={onViewModeChange}
              />
            )
          } else {
            return (
              <ToggleViewMode
                key={action.key}
                viewMode={viewMode}
                onClick={onViewModeChange}
                availableModes={availableViewModes.map((mode) => ({
                  value: mode,
                  label: getViewModeLabel(mode),
                }))}
              />
            )
          }
        }

        return <div key={action.key}>{action.component}</div>
      })}
    </>
  )
}

function getViewModeLabel(
  mode: ViewMode.Table | ViewMode.Card | ViewMode.Grid | ViewMode.Map
): string {
  switch (mode) {
    case ViewMode.Table:
      return 'Table'
    case ViewMode.Card:
      return 'Cards'
    case ViewMode.Grid:
      return 'Grid'
    case ViewMode.Map:
      return 'Map'
    default:
      return 'Unknown'
  }
}
