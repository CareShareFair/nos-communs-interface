import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Button,
  Card,
  Container,
  HStack,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react'
import React, { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuArrowLeft, LuCreditCard, LuFilter, LuPencil } from 'react-icons/lu'

import { useAssistantPageContext } from '@/components/admin/assistant/assistantPageContext'
import { FilterCountBadge } from '@/components/atoms/Badge'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminCommunitiesFiltersDrawer } from '@/components/molecules/Admin/Circles/AdminCommunitiesFiltersDrawer'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { AdminUserFiltersDrawer } from '@/components/molecules/Admin/Users/AdminUserFiltersDrawer'
import { AdminCommunitiesTable } from '@/components/molecules/Table/Circles/AdminCommunitiesTable'
import { AdminUserTable } from '@/components/molecules/Table/User/AdminUserTable'
import { Pagination } from '@/components/ui/pagination'
import {
  AdminCommunitiesQueryVariables,
  AdminNetworkDetailView_CirclesDocument,
  AdminNetworkDetailView_CirclesQuery,
  AdminNetworkDetailView_CirclesQueryVariables,
  AdminNetworkDetailView_MembershipsDocument,
  AdminNetworkDetailView_MembershipsQuery,
  AdminNetworkDetailView_MembershipsQueryVariables,
  AdminNetworkDetailView_NetworkDocument,
  AdminNetworkDetailView_NetworkQuery,
  AdminNetworkDetailView_NetworkQueryVariables,
  AdminUsersViewQueryVariables,
} from '@/graphql/api/generated'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'
import { AdminRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useParams } from '@/routing'
import {
  useAdminCommunityFiltersActions,
  useAdminCommunityFiltersState,
  useAdminUserFiltersActions,
  useAdminUserFiltersState,
} from '@/stores/adminFiltersStore'
import type { PageInfo } from '@/types'

import {
  AdminNetworkTerritoryPanel,
  useAdminNetworkTerritory,
} from '../territory/AdminNetworkTerritoryPanel'
import {
  formatSubscriptionPeriod,
  isForbiddenApolloError,
} from './networkAdmin.utils'

export const AdminNetworkDetailView = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const { pageSize, setPageSize } = useAdminPageSize()
  const [activeTab, setActiveTab] = useState('communities')

  // Circles filter state
  const {
    isFiltersOpen: isCirclesFilterOpen,
    activeFiltersCount: activeCirclesFiltersCount,
  } = useAdminCommunityFiltersState()
  const { setFiltersOpen: setCirclesFilterOpen } =
    useAdminCommunityFiltersActions()
  const [circlesFilters, setCirclesFilters] =
    useState<AdminCommunitiesQueryVariables>({})

  // Members filter state
  const {
    isFiltersOpen: isMembersFilterOpen,
    activeFiltersCount: activeMembersFiltersCount,
  } = useAdminUserFiltersState()
  const { setFiltersOpen: setMembersFilterOpen } = useAdminUserFiltersActions()
  const [membersFilters, setMembersFilters] =
    useState<AdminUsersViewQueryVariables>({})

  // Circles pagination state
  const [circlesAfterCursor, setCirclesAfterCursor] = useState<
    string | undefined
  >()
  const [circlesBeforeCursor, setCirclesBeforeCursor] = useState<
    string | undefined
  >()

  // Members pagination state
  const [membersAfterCursor, setMembersAfterCursor] = useState<
    string | undefined
  >()
  const [membersBeforeCursor, setMembersBeforeCursor] = useState<
    string | undefined
  >()

  // 1. Fetch core network data
  const {
    data: networkData,
    loading: networkLoading,
    error: networkError,
  } = useQuery<
    AdminNetworkDetailView_NetworkQuery,
    AdminNetworkDetailView_NetworkQueryVariables
  >(AdminNetworkDetailView_NetworkDocument, {
    variables: {
      id: generatePath(NetworksRoutes.IRI, { slug: slug || '' }),
      disabled: true,
    },
    skip: !slug,
  })

  const network = networkData?.admin_itemNetwork
  useAssistantPageContext({
    kind: 'network',
    id: network?._Id,
    label: network?.name,
  })
  const networkId = network?.id
  const { pendingCount: territoryPendingCount } =
    useAdminNetworkTerritory(networkId)

  // 2. Fetch communities
  const circlesQueryVariables = useMemo(
    (): AdminNetworkDetailView_CirclesQueryVariables => ({
      networkId,
      first: pageSize,
      after: circlesAfterCursor,
      before: circlesBeforeCursor,
      name: circlesFilters.name,
      slug: circlesFilters.slug,
      description: circlesFilters.description,
      city: circlesFilters.city,
      indexable: circlesFilters.indexable,
      demo: circlesFilters.demo,
    }),
    [
      networkId,
      pageSize,
      circlesAfterCursor,
      circlesBeforeCursor,
      circlesFilters,
    ]
  )

  const { data: circlesData, loading: circlesLoading } = useQuery<
    AdminNetworkDetailView_CirclesQuery,
    AdminNetworkDetailView_CirclesQueryVariables
  >(AdminNetworkDetailView_CirclesDocument, {
    variables: circlesQueryVariables,
    skip: !networkId,
  })

  // 3. Fetch memberships
  const membersSearchTerms = useMemo(() => {
    const terms = []
    if (membersFilters.firstname) terms.push(membersFilters.firstname)
    if (membersFilters.lastname) terms.push(membersFilters.lastname)
    if (membersFilters.email) terms.push(membersFilters.email)
    if (membersFilters.postalCode) terms.push(membersFilters.postalCode)
    return terms.join(' ').trim() || undefined
  }, [membersFilters])

  const membersQueryVariables = useMemo(
    (): AdminNetworkDetailView_MembershipsQueryVariables => ({
      networkId,
      first: pageSize,
      after: membersAfterCursor,
      before: membersBeforeCursor,
      searchTerms: membersSearchTerms,
    }),
    [
      networkId,
      pageSize,
      membersAfterCursor,
      membersBeforeCursor,
      membersSearchTerms,
    ]
  )

  const { data: membersData, loading: membersLoading } = useQuery<
    AdminNetworkDetailView_MembershipsQuery,
    AdminNetworkDetailView_MembershipsQueryVariables
  >(AdminNetworkDetailView_MembershipsDocument, {
    variables: membersQueryVariables,
    skip: !networkId,
  })

  const circles = useMemo(
    () =>
      circlesData?.adminCircles?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node)) ??
      [],
    [circlesData?.adminCircles?.edges]
  )

  const users = useMemo(
    () =>
      membersData?.adminNetworkMemberships?.edges
        ?.map((edge) => edge?.node?.user)
        .filter((node): node is NonNullable<typeof node> => Boolean(node)) ??
      [],
    [membersData?.adminNetworkMemberships?.edges]
  )

  const circlesPageInfo = useMemo((): PageInfo | undefined => {
    const pageInfo = circlesData?.adminCircles?.pageInfo
    if (!pageInfo) return undefined
    return {
      endCursor: pageInfo.endCursor ?? undefined,
      startCursor: pageInfo.startCursor ?? undefined,
      hasNextPage: pageInfo.hasNextPage,
      hasPreviousPage: pageInfo.hasPreviousPage,
    }
  }, [circlesData?.adminCircles?.pageInfo])

  const membersPageInfo = useMemo((): PageInfo | undefined => {
    const pageInfo = membersData?.adminNetworkMemberships?.pageInfo
    if (!pageInfo) return undefined
    return {
      endCursor: pageInfo.endCursor ?? undefined,
      startCursor: pageInfo.startCursor ?? undefined,
      hasNextPage: pageInfo.hasNextPage,
      hasPreviousPage: pageInfo.hasPreviousPage,
    }
  }, [membersData?.adminNetworkMemberships?.pageInfo])

  const handleCirclesPageSizeChange = useCallback(
    (newPageSize: number) => {
      setPageSize(newPageSize)
      setCirclesAfterCursor(undefined)
      setCirclesBeforeCursor(undefined)
    },
    [setPageSize]
  )

  const handleMembersPageSizeChange = useCallback(
    (newPageSize: number) => {
      setPageSize(newPageSize)
      setMembersAfterCursor(undefined)
      setMembersBeforeCursor(undefined)
    },
    [setPageSize]
  )

  const handleCirclesFiltersChange = useCallback(
    (filters: AdminCommunitiesQueryVariables) => {
      setCirclesFilters((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(filters)) return prev
        return filters
      })
      setCirclesAfterCursor(undefined)
      setCirclesBeforeCursor(undefined)
    },
    []
  )

  const handleMembersFiltersChange = useCallback(
    (filters: AdminUsersViewQueryVariables) => {
      setMembersFilters((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(filters)) return prev
        return filters
      })
      setMembersAfterCursor(undefined)
      setMembersBeforeCursor(undefined)
    },
    []
  )

  if (networkLoading && !network) return <FullScreenLoader />

  if (networkError || !network) {
    return (
      <Container maxW="full" py="8">
        <Text textAlign="center" color="red.500">
          {isForbiddenApolloError(networkError)
            ? t('admin:networks.forbidden')
            : t('admin:networks.loadError')}
        </Text>
      </Container>
    )
  }

  return (
    <>
      <Meta title={`${t('admin:networks.detail.title')} - ${network.name}`} />
      <AdminPageHeader
        title={network.name}
        subtitle={network.description || t('admin:networks.emptyDescription')}
        badge={{
          text: network.deletedAt
            ? t('admin:networks.table.statusDisabled')
            : t('admin:networks.table.statusActive'),
          colorPalette: network.deletedAt ? 'red' : 'green',
        }}
        actions={
          <HStack gap="2">
            <Button variant="outline" asChild>
              <Link to={AdminRoutes.Networks}>
                <LuArrowLeft />
                {t('admin:actions.back')}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link
                to={generatePath(AdminRoutes.NetworkEdit, {
                  slug: network.slug,
                })}
              >
                <LuPencil />
                {t('admin:actions.edit')}
              </Link>
            </Button>
          </HStack>
        }
      />

      <Container maxW="full" py="8">
        <Tabs.Root
          value={activeTab}
          onValueChange={(details) => setActiveTab(details.value)}
          variant="enclosed"
        >
          <HStack justify="space-between" align="flex-start" mb="4">
            <Tabs.List mb="0">
              <Tabs.Trigger value="communities">
                {t('admin:communities.title')}
                <Badge ml="2" variant="subtle" size="sm">
                  {circlesData?.adminCircles?.totalCount ?? 0}
                </Badge>
              </Tabs.Trigger>
              <Tabs.Trigger value="admins">
                Admins
                <Badge ml="2" variant="subtle" size="sm">
                  {membersData?.adminNetworkMemberships?.totalCount ?? 0}
                </Badge>
              </Tabs.Trigger>
              <Tabs.Trigger value="subscription">
                {t('admin:networks.detail.subscription.title')}
              </Tabs.Trigger>
              <Tabs.Trigger value="territory">
                {t('admin:territory.tab')}
                {territoryPendingCount > 0 && (
                  <Badge
                    ml="2"
                    size="sm"
                    colorPalette="orange"
                    aria-label={t('admin:territory.pendingCount', {
                      count: territoryPendingCount,
                    })}
                  >
                    {territoryPendingCount}
                  </Badge>
                )}
              </Tabs.Trigger>
            </Tabs.List>

            <HStack gap="2">
              {activeTab === 'communities' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCirclesFilterOpen(true)}
                  position="relative"
                >
                  <LuFilter />
                  {t('global:filters')}
                  <FilterCountBadge count={activeCirclesFiltersCount} />
                </Button>
              )}

              {activeTab === 'admins' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMembersFilterOpen(true)}
                  position="relative"
                >
                  <LuFilter />
                  {t('global:filters')}
                  <FilterCountBadge count={activeMembersFiltersCount} />
                </Button>
              )}
            </HStack>
          </HStack>

          <Tabs.Content value="communities">
            {circles.length === 0 && !circlesLoading ? (
              <Card.Root>
                <Card.Body>
                  <Text color="fg.muted">
                    {t('admin:networks.detail.communities.empty')}
                  </Text>
                </Card.Body>
              </Card.Root>
            ) : (
              <Stack gap="4">
                <AdminCommunitiesTable circles={circles} />
                {circlesPageInfo && (
                  <Pagination
                    pageInfo={circlesPageInfo}
                    loading={circlesLoading}
                    setBeforeCursor={setCirclesBeforeCursor}
                    setAfterCursor={setCirclesAfterCursor}
                    currentPageSize={pageSize}
                    onPageSizeChange={handleCirclesPageSizeChange}
                    pageSizeOptions={[10, 20, 50, 100]}
                  />
                )}
              </Stack>
            )}
          </Tabs.Content>

          <Tabs.Content value="admins">
            {users.length === 0 && !membersLoading ? (
              <Card.Root>
                <Card.Body>
                  <Text color="fg.muted">
                    {t('admin:networks.detail.members.empty')}
                  </Text>
                </Card.Body>
              </Card.Root>
            ) : (
              <Stack gap="4">
                <AdminUserTable users={users} />
                {membersPageInfo && (
                  <Pagination
                    pageInfo={membersPageInfo}
                    loading={membersLoading}
                    setBeforeCursor={setMembersBeforeCursor}
                    setAfterCursor={setMembersAfterCursor}
                    currentPageSize={pageSize}
                    onPageSizeChange={handleMembersPageSizeChange}
                    pageSizeOptions={[10, 20, 50, 100]}
                  />
                )}
              </Stack>
            )}
          </Tabs.Content>

          <Tabs.Content value="subscription">
            <Card.Root>
              <Card.Body>
                <Stack gap="3">
                  <Text fontWeight="medium" mb="2">
                    {t('admin:networks.detail.subscription.title')}
                  </Text>
                  {network.subscription ? (
                    <Stack gap="3">
                      <HStack gap="4" wrap="wrap">
                        <Badge>
                          {String(network.subscription.status).toLowerCase()}
                        </Badge>
                        <Text>
                          {t('admin:networks.table.subscriptionSeats', {
                            seats: network.subscription.seats ?? '-',
                          })}
                        </Text>
                        <Text>
                          {formatSubscriptionPeriod(
                            network.subscription.startDate,
                            network.subscription.endDate
                          )}
                        </Text>
                        <Text>
                          {t('admin:networks.detail.subscription.plan')}:{' '}
                          {network.subscription.plan?.name ||
                            network.subscription.plan?.slug ||
                            '-'}
                        </Text>
                      </HStack>
                      <HStack>
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            to={generatePath(
                              AdminRoutes.NetworkSubscriptionDetail,
                              {
                                id: network.subscription.id,
                              }
                            )}
                          >
                            <LuCreditCard />
                            {t('admin:networks.detail.subscription.manage')}
                          </Link>
                        </Button>
                      </HStack>
                    </Stack>
                  ) : (
                    <HStack>
                      <Text color="fg.muted">
                        {t('admin:networks.detail.subscription.none')}
                      </Text>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={AdminRoutes.NetworkSubscriptions}>
                          <LuCreditCard />
                          {t(
                            'admin:networks.detail.subscription.goToSubscriptions'
                          )}
                        </Link>
                      </Button>
                    </HStack>
                  )}
                </Stack>
              </Card.Body>
            </Card.Root>
          </Tabs.Content>

          <Tabs.Content value="territory">
            {networkId && (
              <AdminNetworkTerritoryPanel
                networkIri={networkId}
                networkName={network.name}
              />
            )}
          </Tabs.Content>
        </Tabs.Root>

        {/* Filters Drawers */}
        <AdminCommunitiesFiltersDrawer
          isOpen={isCirclesFilterOpen}
          onClose={() => setCirclesFilterOpen(false)}
          onCommunitiesFiltersChange={handleCirclesFiltersChange}
          isLoading={circlesLoading}
          onToggle={() => setCirclesFilterOpen(!isCirclesFilterOpen)}
        />

        <AdminUserFiltersDrawer
          isOpen={isMembersFilterOpen}
          onClose={() => setMembersFilterOpen(false)}
          onFiltersChange={handleMembersFiltersChange}
          isLoading={membersLoading}
          onToggle={() => setMembersFilterOpen(!isMembersFilterOpen)}
        />
      </Container>
    </>
  )
}
