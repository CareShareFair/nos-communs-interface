import { useTranslation } from 'react-i18next'
import { FaMapMarker, FaProjectDiagram, FaThLarge } from 'react-icons/fa'

import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tooltip } from '@/components/ui/tooltip'
import { ViewMode } from '@/hooks/useViewMode'

type CardMapGraphViewMode = ViewMode.Card | ViewMode.Map | ViewMode.Graph

export const ToggleViewCardMapAndGraphMode = (props: {
  viewMode: CardMapGraphViewMode
  onClick: (mode: CardMapGraphViewMode) => void
}) => {
  const { t } = useTranslation()
  return (
    <SegmentedControl
      hideBelow="md"
      onValueChange={(e) => {
        if (e.value) {
          props.onClick(e.value as CardMapGraphViewMode)
        }
      }}
      defaultValue={props.viewMode}
      items={[
        {
          value: ViewMode.Card,
          label: (
            <Tooltip content={t('global:viewMode.cards')}>
              <FaThLarge />
            </Tooltip>
          ),
        },
        {
          value: ViewMode.Map,
          label: (
            <Tooltip content={t('global:viewMode.map')}>
              <FaMapMarker />
            </Tooltip>
          ),
        },
        {
          value: ViewMode.Graph,
          label: (
            <Tooltip content={t('global:viewMode.graph')}>
              <FaProjectDiagram />
            </Tooltip>
          ),
        },
      ]}
    />
  )
}
