import { useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  Container,
  Heading,
  useBreakpointValue,
} from '@chakra-ui/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaPlus } from 'react-icons/fa'
import { FiHome } from 'react-icons/fi'

import { FluidCard } from '@/components/atoms/Animation/FluidCard'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { CardListSwiper } from '@/components/molecules/CardListSwiper'
import {
  NetworkCard,
  type NetworkCardNetwork,
} from '@/components/molecules/Cards/NetworkCard/NetworkCard'
import { NetworkMembershipsTable } from '@/components/molecules/Table/Networks/NetworkMembershipsTable'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Switch } from '@/components/ui/switch'
import { MyNetworksEmptyState } from '@/components/views/networks/my/MyNetworksEmptyState'
import { NetworkCircleJoinInvitationDialog } from '@/components/views/networks/my/NetworkCircleJoinInvitationDialog'
import {
  GetUserNetworksDocument,
  GetUserNetworksQuery,
  GetUserNetworksQueryVariables,
  NetworkMembershipsTable__NetworkFragment,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useListView } from '@/hooks/useListView'
import { ViewMode } from '@/hooks/useViewMode'
import { modeAffiche } from '@/nosCommuns/liste/affichage'
import { BasculeAffichage } from '@/nosCommuns/liste/BasculeAffichage'
import { ListeLignes } from '@/nosCommuns/liste/LigneListe'
import { LigneReseau } from '@/nosCommuns/liste/LigneReseau'
import { CommunitiesRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useLocation, useParams } from '@/routing'
import { useMyNetworksListViewStore } from '@/stores/listViewConfigs'

const MyNetworks = () => {
  const { t } = useTranslation()
  const { isCircle, contextName, contextIri } = useContext()
  const location = useLocation()
  const { slug } = useParams<{ slug: string }>()
  const hasInitiallyLoaded = useRef(false)
  const prevCommunityContextIriRef = useRef<string | null | undefined>(
    undefined
  )
  const [stableData, setStableData] = useState<GetUserNetworksQuery>()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')
  const context = isCircle ? 'circle' : undefined
  const isCommunityPath = location.pathname.startsWith('/c/')
  const isNetworkPath = location.pathname.startsWith('/n/')

  const {
    ui,
    filters,
    actions,
    config,
    queryVariables: baseVariables,
    pagination,
    handlePageSizeChange,
  } = useListView({
    useStore: useMyNetworksListViewStore,
    transformFilters: (filters) => ({
      disabled: filters.showDisabled ? true : false,
    }),
  })

  const surTelephone = useBreakpointValue({ base: true, md: false })
  const mode = modeAffiche(ui.viewMode, surTelephone)

  const variables = useMemo(
    () => ({
      ...baseVariables,
    }),
    [baseVariables]
  )

  const { data, loading, refetch } = useQuery<
    GetUserNetworksQuery,
    GetUserNetworksQueryVariables
  >(GetUserNetworksDocument, {
    variables,
    // Same document/variables as /my/networks, but the API filters by X-Communo-Context-Iri.
    // cache-first would reuse the wrong list when switching personal vs community context.
    fetchPolicy: isCommunityPath ? 'network-only' : 'cache-first',
    notifyOnNetworkStatusChange: false,
  })

  useEffect(() => {
    if (data?.myNetworks?.edges && !loading) {
      setStableData(data)
      hasInitiallyLoaded.current = true
    }
  }, [data, loading])

  useEffect(() => {
    if (!isCommunityPath) {
      prevCommunityContextIriRef.current = undefined
      return
    }
    if (!contextIri) {
      return
    }

    const prev = prevCommunityContextIriRef.current
    prevCommunityContextIriRef.current = contextIri

    // Initial community load: useQuery (network-only) already fetches.
    if (prev === undefined) {
      return
    }
    if (prev === contextIri) {
      return
    }

    hasInitiallyLoaded.current = false
    setStableData(undefined)
    void refetch()
  }, [contextIri, isCommunityPath, refetch])

  const currentData = stableData || data
  const networks = useMemo(
    () =>
      currentData?.myNetworks?.edges
        ?.map((edge) => edge.node)
        .filter((node) => node != null) || [],
    [currentData?.myNetworks?.edges]
  )

  const networksForTable = useMemo(
    () =>
      currentData?.myNetworks?.edges
        ?.map((edge) => edge.node)
        .filter(
          (node): node is NetworkMembershipsTable__NetworkFragment =>
            node != null
        ) || [],
    [currentData?.myNetworks?.edges]
  )

  const pageInfo = data?.myNetworks?.pageInfo
  const totalCount = data?.myNetworks?.totalCount || 0
  const hasData = networks.length > 0
  const showDisabled = filters.filters?.showDisabled ?? false
  const emptyState = showDisabled ? (
    <EmptyState
      title={t('networks.my_networks.index.empty.disabled.title')}
      description={t('networks.my_networks.index.empty.disabled.description')}
    />
  ) : (
    <MyNetworksEmptyState />
  )

  const showInitialLoader = loading && !hasInitiallyLoaded.current

  return (
    <>
      <Meta title={t('networks.my_networks.meta.title')} />
      <NetworkCircleJoinInvitationDialog />

      {showInitialLoader ? (
        <FullScreenLoader />
      ) : (
        <Container>
          {(isCommunityPath || isNetworkPath) && slug ? (
            <BreadcrumbRoot py={2} color="brand.600">
              <BreadcrumbLink asChild>
                <Link to="/">
                  <FiHome />
                </Link>
              </BreadcrumbLink>
              {contextName ? (
                <BreadcrumbLink asChild>
                  <Link
                    to={
                      isCommunityPath
                        ? generatePath(CommunitiesRoutes.Dashboard, { slug })
                        : generatePath(NetworksRoutes.Dashboard, { slug })
                    }
                  >
                    {contextName}
                  </Link>
                </BreadcrumbLink>
              ) : null}
              <BreadcrumbCurrentLink>
                {t(
                  isCommunityPath
                    ? 'menu.my.networks_circle'
                    : 'menu.my.networks'
                )}
              </BreadcrumbCurrentLink>
            </BreadcrumbRoot>
          ) : null}
          <Heading size="3xl" py="6">
            {t('menu.my.networks', { context })}
          </Heading>

          <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
            <Card.Body gap={10}>
              <TabNavigationLayout
                tabs={[]}
                leftActions={[
                  {
                    key: 'showDisabled',
                    component: (
                      <Switch
                        colorPalette="brand"
                        checked={Boolean(filters.filters?.showDisabled)}
                        onCheckedChange={(e: { checked: boolean }) =>
                          filters.updateFilters({ showDisabled: e.checked })
                        }
                      >
                        {t('networks.my_networks.index.actions.showDisabled')}
                      </Switch>
                    ),
                  },
                ]}
                actions={[
                  {
                    key: 'toggleViewMode',
                    component: (
                      <BasculeAffichage
                        viewMode={
                          ui.viewMode as
                            ViewMode.List | ViewMode.Table | ViewMode.Card
                        }
                        onClick={(choix) => ui.setViewMode(choix)}
                      />
                    ),
                  },
                  {
                    key: 'newNetwork',
                    component: (
                      <Button colorPalette="brand" asChild>
                        <Link to={NetworksRoutes.New}>
                          <FaPlus />
                          {t('networks.my_networks.index.actions.create')}
                        </Link>
                      </Button>
                    ),
                  },
                ]}
              >
                {!hasData ? (
                  emptyState
                ) : (
                  <>
                    {mode === ViewMode.List ? (
                      <Box pt={4}>
                        <ListeLignes>
                          {networks.map((network) => (
                            <li key={network.id}>
                              <LigneReseau
                                reseau={network as NetworkCardNetwork}
                                variables={variables}
                              />
                            </li>
                          ))}
                        </ListeLignes>
                      </Box>
                    ) : mode === ViewMode.Table ? (
                      <NetworkMembershipsTable
                        networks={networksForTable}
                        variables={variables}
                      />
                    ) : (
                      <Box pt={10}>
                        <CardListSwiper
                          items={networks}
                          getKey={(network) => network.id}
                          columns={{ base: 1, md: 3, lg: 4 }}
                          gap={10}
                          loading={loading}
                          renderCard={(network) => (
                            <Box h="100%" minH={0}>
                              <FluidCard fillHeight>
                                <NetworkCard
                                  network={network as NetworkCardNetwork}
                                  listQueryVariables={variables}
                                  fillHeight
                                />
                              </FluidCard>
                            </Box>
                          )}
                        />
                      </Box>
                    )}
                    <Pagination
                      pageInfo={pageInfo}
                      totalCount={totalCount}
                      pageSize={ui.pageSize}
                      onNextPage={pagination.goToNextPage}
                      onPreviousPage={pagination.goToPreviousPage}
                      onPageSizeChange={handlePageSizeChange}
                      pageSizeOptions={config.config.pageSizeOptions}
                    />
                  </>
                )}
              </TabNavigationLayout>
            </Card.Body>
          </Card.Root>
        </Container>
      )}
    </>
  )
}

export const MyNetworksPage = MyNetworks

export const MyNetworksView = inUserSpace((_props: WithUserProps) => (
  <MyNetworks />
))
