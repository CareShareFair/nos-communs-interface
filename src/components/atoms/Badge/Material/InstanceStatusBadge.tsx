import { Badge } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

export const InstanceStatusColorPalette = {
  available: 'green',
  maintenance: 'yellow',
  inactive: 'gray',
} as const

export type InstanceStatus = keyof typeof InstanceStatusColorPalette

export const InstanceStatusBadge = ({
  status,
}: {
  status: InstanceStatus | string | null | undefined
}) => {
  const { t } = useTranslation()
  if (!status || !(status in InstanceStatusColorPalette)) {
    return null
  }
  const colorPalette =
    InstanceStatusColorPalette[status as InstanceStatus] ?? 'gray'
  return (
    <Badge colorPalette={colorPalette}>
      {t(`enum.material.instance.status.${status}`)}
    </Badge>
  )
}
