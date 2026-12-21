import { Badge } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { TerritorySourceStatus } from './territoryStatus'

const COLORS: Record<TerritorySourceStatus, string> = {
  none: 'gray',
  awaiting: 'blue',
  beffroi: 'green',
  declaredPending: 'orange',
  declaredValidated: 'green',
}

/** "INSEE", "Déclarée — en attente de validation", "Déclarée — validée"… */
export const TerritorySourceBadge = ({
  status,
}: {
  status: TerritorySourceStatus
}) => {
  const { t } = useTranslation()
  if (status === 'none') return null

  return (
    <Badge colorPalette={COLORS[status]} variant="subtle">
      {t(`territory.source.${status}`)}
    </Badge>
  )
}
