import { useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  Container,
  Heading,
  useBreakpointValue,
} from '@chakra-ui/react'
import { useQueryState } from 'nuqs'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaCompass } from 'react-icons/fa'

import { useAuth } from '@/auth/useAuth'
import { FluidCard } from '@/components/atoms/Animation/FluidCard'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { CardListSwiper } from '@/components/molecules/CardListSwiper'
import { CommunityCard } from '@/components/molecules/Cards/CommunityCard/CommunityCard'
import { CtaVertical } from '@/components/molecules/CTA/CtaVertical'
import { CircleMembershipsTable } from '@/components/molecules/Table/Circles/CircleMembershipsTable'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Pagination } from '@/components/ui/pagination'
import {
  GetUserCirclesDocument,
  GetUserCirclesQuery,
  GetUserCirclesQueryVariables,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useListView } from '@/hooks/useListView'
import { ViewMode } from '@/hooks/useViewMode'
import { modeAffiche } from '@/nosCommuns/liste/affichage'
import { BasculeAffichage } from '@/nosCommuns/liste/BasculeAffichage'
import { LigneCommunaute } from '@/nosCommuns/liste/LigneCommunaute'
import { ListeLignes } from '@/nosCommuns/liste/LigneListe'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'
import { useMyCommunitiesListViewStore } from '@/stores/listViewConfigs'

import { DiscoverCommunities } from '../DiscoverCommunities'
import { JoinCommunityInvitationDialog } from '../JoinCommunityInvitationDialog'

const MemoizedCommunityCard = memo(CommunityCard)

const MyCircles = ({ user }: WithUserProps) => {
  const { t } = useTranslation()
  const userSlug = useMemo(() => user?.slug, [user?.slug])
  const auth = useAuth()
  const hasInitiallyLoaded = useRef(false)
  const [stableData, setStableData] = useState<GetUserCirclesQuery>()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')
  const { contextIri } = useContext()
  const surTelephone = useBreakpointValue({ base: true, md: false })

  const {
    ui,
    filters,
    actions,
    config,
    queryVariables: baseVariables,
    pagination,
    handlePageSizeChange,
  } = useListView({
    useStore: useMyCommunitiesListViewStore,
    transformFilters: (filters) => ({
      statusList: filters.statusList,
    }),
  })

  const variables = useMemo(
    () => ({
      ...baseVariables,
      id: `/users/${userSlug}`,
    }),
    [baseVariables, userSlug]
  )

  const [invitationParam] = useQueryState('invitation')
  const invitationId = invitationParam ?? undefined

  const { data, loading } = useQuery<
    GetUserCirclesQuery,
    GetUserCirclesQueryVariables
  >(GetUserCirclesDocument, {
    variables,
    skip: !userSlug,
    fetchPolicy: 'cache-first',
    notifyOnNetworkStatusChange: false,
  })

  useEffect(() => {
    hasInitiallyLoaded.current = false
    setStableData(undefined)
  }, [userSlug, contextIri])

  useEffect(() => {
    if (data?.user?.circleMemberships?.edges && !loading) {
      setStableData(data)
      hasInitiallyLoaded.current = true
    }
  }, [data, loading])

  const currentData = stableData || data
  const circleMemberships = useMemo(
    () =>
      currentData?.user?.circleMemberships?.edges
        ?.map((edge) => edge.node)
        .filter((node) => node != null) || [],
    [currentData?.user?.circleMemberships?.edges]
  )

  const pageInfo = data?.user?.circleMemberships?.pageInfo
  const totalCount = data?.user?.circleMemberships?.totalCount || 0
  const hasData = circleMemberships.length > 0

  const emptyState = (
    <>
      <CtaVertical
        tagline={t('communities.my_communities.index.empty.tagLine')}
        title={t('communities.my_communities.index.empty.title', {
          context: auth.user?.gender,
        })}
        description={t('communities.my_communities.index.empty.description')}
        buttons={[
          {
            // The header's "new" button only shows once there is a community: without this
            // one, the only way to create a first community was the card in the aside.
            key: 'newCircleButton',
            component: (
              <Button asChild>
                <Link to={CommunitiesRoutes.New}>
                  {t('communities.my_communities.index.actions.new')}
                </Link>
              </Button>
            ),
          },
        ]}
      />
      <DiscoverCommunities />
    </>
  )

  if (!userSlug) {
    return <FullScreenLoader />
  }

  if (!hasInitiallyLoaded.current && loading) {
    return <FullScreenLoader />
  }

  return (
    <>
      <Meta title={t('communities.my_communities.meta.title')} />

      <Container>
        <Heading size="3xl" py="6">
          {t('communities.my_communities.index.title')}
        </Heading>

        {(() => {
          if (!hasData) {
            return emptyState
          }

          return (
            <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
              <Card.Body gap={10}>
                <TabNavigationLayout
                  tabs={[]}
                  actions={[
                    {
                      key: 'toggleViewMode',
                      component: (
                        <BasculeAffichage
                          viewMode={
                            ui.viewMode as
                              ViewMode.List | ViewMode.Table | ViewMode.Card
                          }
                          onClick={(mode) => ui.setViewMode(mode)}
                        />
                      ),
                    },
                    {
                      key: 'newCircleButton',
                      component: (
                        <Button asChild size="xs">
                          <Link to={CommunitiesRoutes.New}>
                            {t('communities.my_communities.index.actions.new')}
                          </Link>
                        </Button>
                      ),
                    },
                    {
                      key: 'circleMapButton',
                      component: (
                        <Button
                          variant="solid"
                          colorPalette={'gray'}
                          size="xs"
                          asChild
                        >
                          <Link to={CommunitiesRoutes.Discover}>
                            <FaCompass />
                            {t(
                              'communities.my_communities.index.actions.discover'
                            )}
                          </Link>
                        </Button>
                      ),
                    },
                  ]}
                >
                  {modeAffiche(ui.viewMode, surTelephone) === ViewMode.List ? (
                    <Box pt={4}>
                      <ListeLignes>
                        {circleMemberships.map((node) => (
                          <li key={node.id}>
                            <LigneCommunaute adhesion={node} />
                          </li>
                        ))}
                      </ListeLignes>
                    </Box>
                  ) : ui.viewMode === ViewMode.Table ? (
                    <CircleMembershipsTable
                      circleMemberships={circleMemberships}
                      variables={variables}
                    />
                  ) : (
                    <Box pt={10}>
                      <CardListSwiper
                        items={circleMemberships}
                        getKey={(node) => node.id}
                        columns={{ base: 1, md: 3, lg: 4 }}
                        gap={10}
                        loading={loading}
                        renderCard={(node) => (
                          <FluidCard>
                            <MemoizedCommunityCard
                              circle={node.circle}
                              circleMembership={{
                                id: node.id,
                                status: node.status,
                              }}
                              listRefetchVariables={variables}
                            />
                          </FluidCard>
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
                </TabNavigationLayout>
              </Card.Body>
            </Card.Root>
          )
        })()}
      </Container>

      {invitationId && (
        <JoinCommunityInvitationDialog
          invitationId={invitationId}
          variables={variables}
        />
      )}
    </>
  )
}

export const MyCommunitiesView = inUserSpace(MyCircles)
