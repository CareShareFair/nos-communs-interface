import { useQuery } from '@apollo/client/react'
import { Button, Container, Stack, Text } from '@chakra-ui/react'
import React, { Suspense, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilter } from 'react-icons/lu'

import { FilterCountBadge } from '@/components/atoms/Badge'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { AdminNetworkSubscriptionFiltersDrawer } from '@/components/molecules/Admin/Subscriptions/AdminNetworkSubscriptionFiltersDrawer'
import { AdminNetworkSubscriptionsTable } from '@/components/molecules/Table/Subscriptions/AdminNetworkSubscriptionsTable'
import { Pagination } from '@/components/ui/pagination'
import {
  AdminNetworksForSubscriptionsDocument,
  AdminNetworkSubscriptionsDocument,
} from '@/graphql/api/generated'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'
import {
  SubscriptionsFilterFormData,
  useAdminSubscriptionFiltersActions,
  useAdminSubscriptionFiltersState,
} from '@/stores/adminFiltersStore'

export const AdminNetworkSubscriptionsView = React.memo(() => {
  const { t } = useTranslation()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [pageIndex, setPageIndex] = useState(0)
  const [activeFilters, setActiveFilters] =
    useState<SubscriptionsFilterFormData>({
      status: '',
      networkId: '',
    })

  const { isFiltersOpen, activeFiltersCount } =
    useAdminSubscriptionFiltersState()
  const { setFiltersOpen } = useAdminSubscriptionFiltersActions()

  const { data, loading, error } = useQuery(AdminNetworkSubscriptionsDocument, {
    variables: {
      first: 500,
    },
  })

  const { data: networksData } = useQuery(AdminNetworksForSubscriptionsDocument)

  const subscriptions = useMemo(
    () =>
      data?.networkSubscriptions?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node)) ||
      [],
    [data?.networkSubscriptions?.edges]
  )
  const totalCount = subscriptions.length

  const handleFiltersChange = useCallback(
    (filters: SubscriptionsFilterFormData) => {
      setActiveFilters(filters)
      setPageIndex(0)
    },
    []
  )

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

  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter((subscription) => {
      if (
        activeFilters.status &&
        subscription.status !== activeFilters.status
      ) {
        return false
      }
      if (
        activeFilters.networkId &&
        subscription.network?.id !== activeFilters.networkId
      ) {
        return false
      }
      return true
    })
  }, [subscriptions, activeFilters])

  const totalFilteredCount = filteredSubscriptions.length
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / pageSize))
  const normalizedPageIndex = Math.min(pageIndex, totalPages - 1)
  const pageStart = normalizedPageIndex * pageSize
  const pageEnd = pageStart + pageSize
  const paginatedSubscriptions = filteredSubscriptions.slice(pageStart, pageEnd)

  return (
    <>
      <Meta title={t('admin:subscriptions.title')} />

      <AdminPageHeader
        title={t('admin:subscriptions.title')}
        badge={{
          text: `${totalFilteredCount} ${t('admin:subscriptions.subscriptions')}`,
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
            ) : paginatedSubscriptions.length > 0 ? (
              <>
                <AdminNetworkSubscriptionsTable
                  subscriptions={paginatedSubscriptions}
                />
                <Pagination
                  pageInfo={{
                    startCursor: `${pageStart}`,
                    endCursor: `${Math.min(pageEnd, totalFilteredCount)}`,
                    hasNextPage: pageEnd < totalFilteredCount,
                    hasPreviousPage: normalizedPageIndex > 0,
                  }}
                  totalCount={totalFilteredCount}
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

      <AdminNetworkSubscriptionFiltersDrawer
        isOpen={isFiltersOpen}
        onClose={() => setFiltersOpen(false)}
        onToggle={handleToggleFilters}
        isLoading={loading}
        onFiltersChange={handleFiltersChange}
        networks={networksData?.networks}
      />
    </>
  )
})
