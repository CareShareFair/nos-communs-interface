import { Badge } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

export const StatusColorPalette = {
  published: 'green',
  draft: 'gray',
  paused: 'red',
}

export const StatusBadge = ({
  status,
}: {
  status: 'published' | 'draft' | 'paused'
}) => {
  const { t } = useTranslation()
  return (
    <Badge colorPalette={StatusColorPalette[status]}>
      {t(`enum.material.status.${status}`)}
    </Badge>
  )
}
