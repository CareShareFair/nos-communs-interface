import { useMutation, useQuery } from '@apollo/client/react'
import {
  Alert,
  Box,
  BreadcrumbLink,
  Card,
  Container,
  Flex,
  HStack,
  Text,
} from '@chakra-ui/react'
import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'

import { DangerButton } from '@/components/atoms/Button'
import { ToggleViewCardMapAndGraphMode } from '@/components/atoms/Button/ToggleViewCardMapAndGraphMode'
import { H2, H3 } from '@/components/atoms/Heading'
import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { NetworkCommunitiesManager } from '@/components/molecules/Form/Networks/NetworkCommunitiesManager'
import { NetworkReactivateDialogContent } from '@/components/molecules/Networks/NetworkReactivateDialogContent'
import { CommunitiesSearchBar } from '@/components/molecules/Search/CommunitiesSearchBar'
import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import {
  BreadcrumbCurrentLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Tag } from '@/components/ui/tag'
import { CommunitiesList } from '@/components/views/circles/CommunitiesList'
import {
  CommunitiesMap_CommunityFragment,
  CommunityCard_CommunityFragment,
  NetworkLogoFragment,
  NetworkMembershipsTable__ReactivateNetworkDocument,
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
  NetworkShowView_SearchMaterialsCountDocument,
  SearchCommunitiesDocument,
  SearchCommunitiesQuery,
  SearchCommunitiesQueryVariables,
} from '@/graphql/api/generated'
import { buildRefetchQueriesAfterNetworkShowMutation } from '@/graphql/networkListRefetchQueries'
import { useViewMode, ViewMode } from '@/hooks/useViewMode'
import { CommunitiesRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import {
  type NetworkShowViewLoaderData,
  networkShowViewRouteId,
} from '@/routes/loaders/contextualDashboardLoaders'
import {
  generatePath,
  Link,
  useNavigate,
  useParams,
  useRouteLoaderData,
} from '@/routing'

import { toBuilderCircles } from './builder/builderCircles'
import type { BuilderGraphNodeTarget } from './builder/NetworkBuilderGraph'
import { NetworkShowViewContentSkeleton } from './NetworkShowViewSkeleton'
import {
  type NetworkShowCircleNode,
  useNetworkShowGraphData,
} from './useNetworkShowGraphData'

// The map library (~1 MB) ships inside CommunitiesMap; load it only when the map
// view is actually rendered.
const CommunitiesMap = dynamic(
  () =>
    import('@/components/views/circles/CommunitiesMap').then(
      (m) => m.CommunitiesMap
    ),
  { ssr: false }
)

// d3 (graph view) — load it on demand on the client.
const NetworkBuilderGraph = dynamic(
  () =>
    import('./builder/NetworkBuilderGraph').then((m) => m.NetworkBuilderGraph),
  { ssr: false }
)

const NetworkShow = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  const loaderData = useRouteLoaderData(
    networkShowViewRouteId
  ) as NetworkShowViewLoaderData
  const { canManageNetworkCommunities, networkPreview } = loaderData
  if (!slug) {
    throw new Error('slug is required')
  }

  const [searchTerms, setSearchTerms] = useState('')
  const [debouncedSearchTerms, setDebouncedSearchTerms] = useState('')
  const [reactivateDialogOpen, setReactivateDialogOpen] = useState(false)
  const [reactivateProcessing, setReactivateProcessing] = useState(false)
  const [deferHeavyContent, setDeferHeavyContent] = useState(true)
  const [viewMode, setViewMode] = useViewMode<
    ViewMode.Card | ViewMode.Map | ViewMode.Graph
  >(ViewMode.Graph, 'network-show-view-mode')

  const dialogContentBg = useColorModeValue('white', 'gray.900')

  const networkIri = useMemo(
    () => generatePath(NetworksRoutes.IRI, { slug }),
    [slug]
  )

  useDebounce(
    () => {
      setDebouncedSearchTerms(searchTerms)
    },
    300,
    [searchTerms]
  )

  const { data, loading, error, refetch } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: {
      id: networkIri,
    },
  })

  useEffect(() => {
    setDeferHeavyContent(true)
    const id = window.setTimeout(() => {
      setDeferHeavyContent(false)
    }, 0)
    return () => window.clearTimeout(id)
  }, [slug])

  const [reactivateNetworkMutation] = useMutation(
    NetworkMembershipsTable__ReactivateNetworkDocument
  )

  const refetchQueriesAfterReactivate = useMemo(
    () => buildRefetchQueriesAfterNetworkShowMutation(networkIri),
    [networkIri]
  )

  const handleReactivateConfirm = async () => {
    const n = data?.network
    if (!n?.id) return
    setReactivateProcessing(true)
    try {
      await reactivateNetworkMutation({
        variables: { id: n.id },
        refetchQueries: refetchQueriesAfterReactivate,
      })
      toast.success(t('toasts:networks.reactivate.success'))
      setReactivateDialogOpen(false)
    } catch {
      toast.error(t('toasts:networks.reactivate.error'))
    } finally {
      setReactivateProcessing(false)
    }
  }

  const { data: searchedCommunitiesData } = useQuery<
    SearchCommunitiesQuery,
    SearchCommunitiesQueryVariables
  >(SearchCommunitiesDocument, {
    variables: {
      first: 100,
      searchTerms: debouncedSearchTerms,
    },
    skip: debouncedSearchTerms.length === 0,
  })
  const networkFromQuery = data?.network

  const displayName = networkFromQuery?.name ?? networkPreview?.name ?? slug
  const displayDescription =
    networkFromQuery?.description ?? networkPreview?.description
  const displaySlug = networkFromQuery?.slug ?? networkPreview?.slug ?? slug
  const mergedDeletedAt =
    networkFromQuery?.deletedAt ?? networkPreview?.deletedAt

  const headerLogoNetwork: NetworkLogoFragment | null = useMemo(() => {
    if (networkFromQuery) {
      return {
        name: networkFromQuery.name,
        squareIcon: networkFromQuery.squareIcon ?? undefined,
      }
    }
    if (networkPreview) {
      return {
        name: networkPreview.name,
        squareIcon: networkPreview.squareIcon ?? undefined,
      }
    }
    return null
  }, [networkFromQuery, networkPreview])

  const circleSlugs = useMemo(
    () =>
      networkFromQuery?.circles?.edges
        ?.map((e) => e?.node?.slug)
        .filter((s): s is string => Boolean(s)) ?? [],
    [networkFromQuery]
  )

  const { data: materialsCountData, loading: materialsCountLoading } = useQuery(
    NetworkShowView_SearchMaterialsCountDocument,
    {
      variables: { circleSlugs },
      skip: circleSlugs.length === 0,
      fetchPolicy: 'cache-first',
    }
  )

  const communitiesCount =
    networkFromQuery?.circles?.totalCount ?? networkPreview?.circles?.totalCount

  const { filteredCommunities } = useNetworkShowGraphData({
    network: networkFromQuery,
    debouncedSearchTerms,
    searchedCommunitiesEdges: searchedCommunitiesData?.circles?.edges,
    enabled: !deferHeavyContent && debouncedSearchTerms.length > 0,
  })

  const directCommunities = useMemo(
    () =>
      networkFromQuery?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NetworkShowCircleNode => node != null) ?? [],
    [networkFromQuery]
  )

  const visibleCommunities =
    debouncedSearchTerms.length > 0 ? filteredCommunities : directCommunities

  // NetworkShowView circles embed CommunityCard + CommunitiesMap fragments; narrow for list/map props.
  const communitiesForList =
    visibleCommunities as CommunityCard_CommunityFragment[]
  const communitiesForMap =
    visibleCommunities as CommunitiesMap_CommunityFragment[]

  const graphCircles = useMemo(
    () => toBuilderCircles(visibleCommunities),
    [visibleCommunities]
  )

  const handleNodeClick = (node: BuilderGraphNodeTarget) => {
    if (node.type === 'circle' && node.slug) {
      navigate(generatePath(CommunitiesRoutes.Show, { slug: node.slug }))
    } else if (node.type === 'network' && node.slug) {
      navigate(generatePath(NetworksRoutes.MyShow, { slug: node.slug }))
    }
  }

  const handleViewModeChange = (
    mode: ViewMode.Card | ViewMode.Map | ViewMode.Graph
  ) => {
    setViewMode(mode)
  }

  const handleSearchReset = () => {
    setSearchTerms('')
    setDebouncedSearchTerms('')
  }

  if (error) {
    return <div>{t('global:error')}</div>
  }

  if (loading && !networkFromQuery && !networkPreview) {
    return (
      <>
        <Meta title={slug} />
        <Container>
          <BreadcrumbRoot py={2} color="brand.600">
            <BreadcrumbLink asChild>
              <Link to="/">
                <FiHome />
              </Link>
            </BreadcrumbLink>
            <BreadcrumbLink asChild>
              <Link to={generatePath(NetworksRoutes.MyNetworks)}>
                {t('networks.show.breadcrumb.networks')}
              </Link>
            </BreadcrumbLink>
            <BreadcrumbCurrentLink>
              <Skeleton height="20px" width="140px" display="inline-block" />
            </BreadcrumbCurrentLink>
          </BreadcrumbRoot>
          <Flex gap={{ base: 4, md: 6 }} alignItems="flex-start" mb={8}>
            <Skeleton
              boxSize={{ base: '100px', md: '120px' }}
              borderRadius="lg"
              flexShrink={0}
            />
            <Flex flexDir="column" gap={2} flex={1} minW={0}>
              <Flex justifyContent="space-between" align="flex-start" gap={4}>
                <Skeleton height="40px" maxW="280px" flex={1} />
                <Skeleton height="40px" width="88px" borderRadius="md" />
              </Flex>
              <Skeleton height="14px" maxW="md" />
              <Skeleton height="14px" maxW="lg" />
              <HStack gap={2} pt={1}>
                <Skeleton height="22px" width="88px" borderRadius="full" />
                <Skeleton height="22px" width="88px" borderRadius="full" />
              </HStack>
            </Flex>
          </Flex>
          <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
            <Card.Body gap={{ base: 4, md: 10 }}>
              <NetworkShowViewContentSkeleton />
            </Card.Body>
          </Card.Root>
        </Container>
      </>
    )
  }

  if (!loading && !networkFromQuery) {
    return <div>{t('global:error')}</div>
  }

  // Only block the card on the initial load. Refetches must not swap the whole card for a
  // skeleton (would unmount NetworkCommunitiesManager and replay aside loading).
  const showCardSkeleton = loading && !networkFromQuery

  const materialsCount = materialsCountData?.searchMaterials?.totalCount
  /** True only while the first materials-count response is in flight (not on refetch if cache keeps data). */
  const materialsTagPending =
    networkFromQuery != null &&
    circleSlugs.length > 0 &&
    materialsCountLoading &&
    materialsCount === undefined

  const isNetworkDisabled = mergedDeletedAt != null

  return (
    <>
      <Meta title={displayName} />
      <Container>
        <BreadcrumbRoot py={2} color="brand.600">
          <BreadcrumbLink asChild>
            <Link to="/">
              <FiHome />
            </Link>
          </BreadcrumbLink>
          <BreadcrumbLink asChild>
            <Link to={generatePath(NetworksRoutes.MyNetworks)}>
              {t('networks.show.breadcrumb.networks')}
            </Link>
          </BreadcrumbLink>
          <BreadcrumbCurrentLink>{displayName}</BreadcrumbCurrentLink>
        </BreadcrumbRoot>
        <Flex flexDir={'column'} gap="5">
          {isNetworkDisabled && (
            <Alert.Root status="warning" variant="subtle">
              <Alert.Indicator />
              <Alert.Content flex="1">
                <Alert.Title>
                  {t('networks.show.disabledBanner.title')}
                </Alert.Title>
                <Alert.Description>
                  {t('networks.show.disabledBanner.description')}
                </Alert.Description>
              </Alert.Content>
              {canManageNetworkCommunities && (
                <Button
                  colorPalette="brand"
                  size="sm"
                  onClick={() => setReactivateDialogOpen(true)}
                >
                  {t('networks.show.disabledBanner.republish')}
                </Button>
              )}
            </Alert.Root>
          )}
          <Flex
            gap={{ base: 4, md: 6 }}
            alignItems="flex-start"
            w="100%"
            flexDir="row"
          >
            {headerLogoNetwork ? (
              <NetworkLogo
                network={headerLogoNetwork}
                boxSize={{ base: '100px', md: '120px' }}
                shape="rounded"
                flexShrink={0}
              />
            ) : null}
            <Flex flexDir="column" gap={1} flex={1} minW={0}>
              <Flex
                justifyContent="space-between"
                alignItems="flex-start"
                gap={4}
                w="100%"
                flexWrap="wrap"
              >
                <HStack flex={1} minW={0} gap={3} alignItems="center">
                  <H2>{displayName}</H2>
                  {networkFromQuery?.isDemo ? (
                    <Tag size="sm" colorPalette="orange" variant="subtle">
                      {t('networks.demo.networkBadge')}
                    </Tag>
                  ) : null}
                </HStack>
                {isNetworkDisabled ? (
                  <Button colorPalette={'brand'} disabled flexShrink={0}>
                    {t('global:edit')}
                  </Button>
                ) : (
                  <Button colorPalette={'brand'} asChild flexShrink={0}>
                    <Link
                      to={generatePath(NetworksRoutes.Edit, {
                        slug: displaySlug,
                      })}
                    >
                      {t('global:edit')}
                    </Link>
                  </Button>
                )}
              </Flex>
              {displayDescription ? (
                <Text color="fg.muted" lineClamp={2}>
                  {displayDescription}
                </Text>
              ) : null}
              {!networkFromQuery ? (
                <HStack gap={2} flexWrap="wrap" pt={1}>
                  <Skeleton height="22px" width="100px" borderRadius="full" />
                  <Skeleton height="22px" width="100px" borderRadius="full" />
                </HStack>
              ) : (
                <HStack gap={2} flexWrap="wrap" pt={1}>
                  {communitiesCount === undefined ||
                  communitiesCount === null ? (
                    <Skeleton height="22px" width="100px" borderRadius="full" />
                  ) : (
                    <Tag size="sm" variant="subtle" colorPalette="gray">
                      {t('networks.show.tags.communities', {
                        count: communitiesCount,
                      })}
                    </Tag>
                  )}
                  {circleSlugs.length === 0 ? (
                    <Tag size="sm" variant="subtle" colorPalette="gray">
                      {t('networks.show.tags.materials', { count: 0 })}
                    </Tag>
                  ) : materialsTagPending ? (
                    <Skeleton height="22px" width="100px" borderRadius="full" />
                  ) : (
                    <Tag size="sm" variant="subtle" colorPalette="gray">
                      {t('networks.show.tags.materials', {
                        count: materialsCount ?? 0,
                      })}
                    </Tag>
                  )}
                </HStack>
              )}
            </Flex>
          </Flex>
          <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
            <Card.Body gap={{ base: 4, md: 10 }}>
              {showCardSkeleton ? (
                <NetworkShowViewContentSkeleton />
              ) : deferHeavyContent ? (
                <NetworkShowViewContentSkeleton />
              ) : (
                <TabNavigationLayout
                  {...{
                    tabs: [],
                    actions: [
                      {
                        key: 'search',
                        component: (
                          <CommunitiesSearchBar
                            searchTerms={searchTerms}
                            onSearchChange={setSearchTerms}
                            onReset={handleSearchReset}
                          />
                        ),
                      },
                      {
                        key: 'toggleViewMode',
                        component: (
                          <ToggleViewCardMapAndGraphMode
                            viewMode={viewMode}
                            onClick={handleViewModeChange}
                          />
                        ),
                      },
                    ],
                  }}
                >
                  <Box py={{ base: 2, md: 4 }}>
                    {viewMode === ViewMode.Graph ? (
                      networkFromQuery && graphCircles.length > 0 ? (
                        <NetworkBuilderGraph
                          network={networkFromQuery}
                          circles={graphCircles}
                          communitiesCount={
                            communitiesCount ?? graphCircles.length
                          }
                          onNodeClick={handleNodeClick}
                          height={{ base: '480px', md: '640px' }}
                          editable={false}
                        />
                      ) : (
                        <Text color="fg.muted" textAlign="center" py={8}>
                          {t('networks.show.noCommunities', {
                            defaultValue: 'Aucune communauté dans ce réseau',
                          })}
                        </Text>
                      )
                    ) : viewMode === ViewMode.Card ? (
                      <>
                        <CommunitiesList
                          communities={communitiesForList}
                          useUniformGridCards
                          useCompactCardTitle
                          aside={
                            canManageNetworkCommunities ? (
                              <NetworkCommunitiesManager
                                networkSlug={slug}
                                layout="aside"
                                onCommunitiesUpdated={refetch}
                                managementDisabled={isNetworkDisabled}
                              />
                            ) : null
                          }
                        />
                      </>
                    ) : (
                      <CommunitiesMap
                        communities={communitiesForMap}
                        aside={
                          canManageNetworkCommunities ? (
                            <NetworkCommunitiesManager
                              networkSlug={slug}
                              layout="aside"
                              onCommunitiesUpdated={refetch}
                              managementDisabled={isNetworkDisabled}
                            />
                          ) : null
                        }
                      />
                    )}
                  </Box>
                </TabNavigationLayout>
              )}
            </Card.Body>
          </Card.Root>
        </Flex>
      </Container>
      <DialogRoot
        lazyMount
        open={reactivateDialogOpen}
        onOpenChange={({ open }) => {
          setReactivateDialogOpen(open)
        }}
        role="alertdialog"
        placement="center"
      >
        <DialogBackdrop />
        <DialogContent bg={dialogContentBg} zIndex={1600}>
          <DialogHeader>
            <H3>{t('networks.reactivate.modal.title')}</H3>
          </DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            <NetworkReactivateDialogContent networkName={displayName} />
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReactivateDialogOpen(false)}
              disabled={reactivateProcessing}
            >
              {t('global:cancel')}
            </Button>
            <DangerButton
              onClick={handleReactivateConfirm}
              loading={reactivateProcessing}
            >
              {t('networks.reactivate.modal.confirm')}
            </DangerButton>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
}

// Public network profile — rendered bare like a material/community page (no
// ProfileSidebar / user-space chrome), only the shared HeadBar.
export const NetworkShowView = NetworkShow
