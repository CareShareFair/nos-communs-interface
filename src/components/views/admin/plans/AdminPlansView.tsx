import { useQuery } from '@apollo/client/react'
import { Button, Container, Stack, Text } from '@chakra-ui/react'
import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilter } from 'react-icons/lu'

import { FilterCountBadge } from '@/components/atoms/Badge'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { AdminPlanFiltersDrawer } from '@/components/molecules/Admin/Plans/AdminPlanFiltersDrawer'
import { AdminPlansTable } from '@/components/molecules/Table/Plans/AdminPlansTable'
import { Pagination } from '@/components/ui/pagination'
import { AdminPlansDocument } from '@/graphql/api/generated'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'
import {
  useAdminPlanFiltersActions,
  useAdminPlanFiltersState,
} from '@/stores/adminFiltersStore'

export const AdminPlansView = React.memo(() => {
  const { t } = useTranslation()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [pageIndex, setPageIndex] = useState(0)

  const { isFiltersOpen, activeFiltersCount } = useAdminPlanFiltersState()
  const { setFiltersOpen } = useAdminPlanFiltersActions()

  const { data, loading, error } = useQuery(AdminPlansDocument)

  const plans = useMemo(
    () => (data?.plans || []).filter(Boolean),
    [data?.plans]
  )

  const totalCount = plans.length
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const normalizedPageIndex = Math.min(pageIndex, totalPages - 1)

  useEffect(() => {
    if (pageIndex !== normalizedPageIndex) {
      setPageIndex(normalizedPageIndex)
    }
  }, [normalizedPageIndex, pageIndex])

  const pageStart = normalizedPageIndex * pageSize
  const pageEnd = pageStart + pageSize
  const paginatedPlans = plans.slice(pageStart, pageEnd)

  const pageInfo = {
    startCursor: `${pageStart}`,
    endCursor: `${Math.min(pageEnd, totalCount)}`,
    hasNextPage: pageEnd < totalCount,
    hasPreviousPage: normalizedPageIndex > 0,
  }

  const handleToggleFilters = useCallback(() => {
    setFiltersOpen(!isFiltersOpen)
  }, [isFiltersOpen, setFiltersOpen])

  const handlePageSizeChange = useCallback(
    (newPageSize: number) => {
      setPageSize(newPageSize)
      setPageIndex(0)
    },
    [setPageSize]
  )

  return (
    <>
      <Meta title={t('admin:plans.title')} />

      <AdminPageHeader
        title={t('admin:plans.title')}
        badge={{
          text: `${totalCount} ${t('admin:plans.plans')}`,
          colorPalette: 'blue',
        }}
        actions={
          <Button
            variant="outline"
            onClick={() => setFiltersOpen(true)}
            position="relative"
          >
            <LuFilter />
            {t('global:filters')}
            <FilterCountBadge count={activeFiltersCount} />
          </Button>
        }
      />

      <Container maxW="full" py="8">
        <Suspense fallback={<FullScreenLoader />}>
          <Stack gap="6">
            {error ? (
              <Text textAlign="center" color="red.500" py="8">
                {t('global:error')}
              </Text>
            ) : paginatedPlans.length > 0 ? (
              <>
                <AdminPlansTable plans={paginatedPlans} />
                <Pagination
                  pageInfo={pageInfo}
                  totalCount={totalCount}
                  pageSize={pageSize}
                  onNextPage={() =>
                    setPageIndex((current) =>
                      Math.min(current + 1, totalPages - 1)
                    )
                  }
                  onPreviousPage={() =>
                    setPageIndex((current) => Math.max(current - 1, 0))
                  }
                  pageSizeOptions={[10, 20, 50, 100]}
                  onPageSizeChange={handlePageSizeChange}
                />
              </>
            ) : (
              <Text textAlign="center" color="fg.muted" py="8">
                {loading ? t('global:loading') : t('global:noResult')}
              </Text>
            )}
          </Stack>
        </Suspense>
      </Container>

      <AdminPlanFiltersDrawer
        isOpen={isFiltersOpen}
        onClose={() => setFiltersOpen(false)}
        onToggle={handleToggleFilters}
        isLoading={loading}
      />
    </>
  )
})
