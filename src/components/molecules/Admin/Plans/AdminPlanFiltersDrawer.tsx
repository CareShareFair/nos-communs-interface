import { Separator, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { useAdminPlanFiltersManager } from '@/stores/adminFiltersStore'

import { AdminFilterDrawer } from '../Common/AdminFilterDrawer'

type Props = {
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
  isLoading?: boolean
}

export const AdminPlanFiltersDrawer = ({
  isOpen,
  onClose,
  onToggle,
  isLoading,
}: Props) => {
  const { t } = useTranslation()
  const { resetFilters } = useAdminPlanFiltersManager()

  return (
    <AdminFilterDrawer
      title={t('global:filters')}
      isOpen={isOpen}
      onClose={onClose}
      onReset={resetFilters}
      isLoading={isLoading}
      onToggle={onToggle}
    >
      <Separator />
      <Stack gap="2">
        <Text fontSize="sm" color="fg.muted">
          {t('admin:plans.filters.empty')}
        </Text>
      </Stack>
    </AdminFilterDrawer>
  )
}
