import { Container, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { TodaySection } from '@/components/admin/today/TodaySection'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminDashboardStats } from '@/components/molecules/Admin/Dashboard'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { PeriodFilterProvider } from '@/contexts/PeriodFilterContext'

export const AdminView = () => {
  const { t } = useTranslation()

  return (
    <PeriodFilterProvider>
      <Meta title={t('admin:title')} />

      <AdminPageHeader
        title={t('admin:title')}
        subtitle={t('admin:subtitle')}
        badge={{
          text: 'Dashboard',
          colorPalette: 'brand',
        }}
      />

      <Container maxW="full" py="8">
        <Stack gap="10">
          <TodaySection />
          <AdminDashboardStats />
        </Stack>
      </Container>
    </PeriodFilterProvider>
  )
}
