import { useQuery } from '@apollo/client/react'
import { Box, Card } from '@chakra-ui/react'
import Cookies from 'js-cookie'
import dynamic from 'next/dynamic'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDebounce } from 'react-use'

import { reachableSpaceUrl } from '@/config/env'
import { ToggleViewCardMapAndGraphMode } from '@/components/atoms/Button/ToggleViewCardMapAndGraphMode'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import type { GraphNode } from '@/components/molecules/Graph/NetworkGraph'
import { useGraphData } from '@/components/molecules/Graph/useGraphData'
import { CommunitiesSearchBar } from '@/components/molecules/Search/CommunitiesSearchBar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Pagination } from '@/components/ui/pagination'
import {
  DiscoverCommunitiesWithNetworksDocument,
  DiscoverCommunitiesWithNetworksQuery,
  DiscoverCommunitiesWithNetworksQueryVariables,
} from '@/graphql/api/generated'
import { usePagination } from '@/hooks/usePagination'
import { useViewMode, ViewMode } from '@/hooks/useViewMode'
import { CommunitiesRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'
import { generatePath } from '@/routing'

import { CommunitiesList } from './CommunitiesList'

// The map library (~1 MB) ships inside CommunitiesMap. Load it only when the user
// switches to the map view, keeping it out of the default (card) view's path.
const CommunitiesMap = dynamic(
  () => import('./CommunitiesMap').then((m) => m.CommunitiesMap),
  { ssr: false }
)

// d3 (graph view) is only used behind the graph toggle — load it on demand.
const NetworkGraph = dynamic(
  () =>
    import('@/components/molecules/Graph/NetworkGraph').then(
      (m) => m.NetworkGraph
    ),
  { ssr: false }
)

interface SearchFormData {
  searchTerms: string
}

const DEFAULT_PAGE_SIZE = 20
const SEARCH_TERMS_COOKIE_NAME = 'discover-communities-search-terms'
const COOKIE_EXPIRY_DAYS = 30

export const DiscoverCommunities = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  // Load search terms from cookie on mount
  const savedSearchTerms = useMemo(() => {
    if (typeof window !== 'undefined') {
      return Cookies.get(SEARCH_TERMS_COOKIE_NAME) || ''
    }
    return ''
  }, [])

  const [searchTerms, setSearchTerms] = useState(savedSearchTerms)
  const [debouncedSearchTerms, setDebouncedSearchTerms] =
    useState<string>(savedSearchTerms)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [viewMode, setViewMode] = useViewMode<
    ViewMode.Map | ViewMode.Card | ViewMode.Graph
  >(ViewMode.Card, 'discover-communities-view-mode')

  const pagination = usePagination({ pageSize })

  const handleViewModeChange = (
    mode: ViewMode.Map | ViewMode.Card | ViewMode.Graph
  ) => {
    setViewMode(mode)
    if (mode === ViewMode.Card) {
      pagination.resetPagination()
    }
  }

  useDebounce(
    () => {
      setDebouncedSearchTerms(searchTerms)
    },
    300,
    [searchTerms]
  )

  // Save search terms to cookie when debounced value changes
  useEffect(() => {
    if (debouncedSearchTerms) {
      Cookies.set(SEARCH_TERMS_COOKIE_NAME, debouncedSearchTerms, {
        expires: COOKIE_EXPIRY_DAYS,
        sameSite: 'lax',
      })
    } else {
      Cookies.remove(SEARCH_TERMS_COOKIE_NAME)
    }
  }, [debouncedSearchTerms])

  useEffect(() => {
    pagination.resetPagination()
  }, [debouncedSearchTerms])

  const handleReset = () => {
    setSearchTerms('')
    setDebouncedSearchTerms('')
    Cookies.remove(SEARCH_TERMS_COOKIE_NAME)
    pagination.resetPagination()
  }

  const { data, loading: discoverCommunitiesLoading } = useQuery<
    DiscoverCommunitiesWithNetworksQuery,
    DiscoverCommunitiesWithNetworksQueryVariables
  >(DiscoverCommunitiesWithNetworksDocument, {
    variables: {
      first:
        viewMode === ViewMode.Map || viewMode === ViewMode.Graph
          ? 100
          : pageSize,
      searchTerms: debouncedSearchTerms || '',
      afterCursor:
        viewMode === ViewMode.Card
          ? pagination.variables.afterCursor
          : undefined,
      beforeCursor:
        viewMode === ViewMode.Card
          ? pagination.variables.beforeCursor
          : undefined,
    },
  })

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    pagination.resetPagination()
  }

  const communities = useMemo(
    () =>
      data?.circles?.edges
        ?.map((edge) => edge.node)
        .filter((node) => node !== undefined) || [],
    [data]
  )

  const networks = useMemo(
    () =>
      data?.networks?.edges
        ?.map((edge) => edge.node)
        .filter((node) => node !== undefined) || [],
    [data]
  )

  // Prepare graph data
  const { nodes, links } = useGraphData(
    communities.map((circle) => ({
      id: circle.id,
      slug: circle.slug,
      name: circle.name,
      logo: circle.logo,
      membersCount: circle.membershipsForGraph?.totalCount || 0,
      parents: circle.parents,
      children: circle.children,
      networks: circle.networks,
    })),
    networks.map((network) => ({
      id: network.id,
      slug: network.slug,
      name: network.name,
      squareIcon: network.squareIcon,
      circles: network.circles,
    })),
    {
      includeAllNetworks: true,
    }
  )

  const handleNodeClick = (node: GraphNode) => {
    if (node.type === 'circle' && node.slug) {
      navigate(generatePath(CommunitiesRoutes.Show, { slug: node.slug }))
      return
    }

    if (node.type === 'network' && node.slug) {
      // A dedicated space is listed here like any other network, and following it has to
      // lead to the space itself — that is where its content lives. The address comes from
      // the API rather than being derived from the slug: a network may answer on its own
      // domain (partage.ma-ville.fr), and only the API knows which one actually serves.
      const target = networks.find((network) => network.slug === node.slug)
      if (target?.dedicatedSpaceUrl) {
        window.location.assign(reachableSpaceUrl(target.dedicatedSpaceUrl))
        return
      }

      // An isolated network with no address yet is between activation and its first
      // certificate — minutes, sometimes a day if the owner is still editing DNS. Its
      // platform dashboard exists but the scope filter has emptied it, so sending anyone
      // there shows a blank page that explains nothing. Nowhere is better than nowhere
      // convincing; the card stays put until the space can actually receive visitors.
      if (target?.isolated) {
        return
      }

      navigate(generatePath(NetworksRoutes.Dashboard, { slug: node.slug }))
    }
  }

  const pageInfo = data?.circles?.pageInfo
  const totalCount = data?.circles?.totalCount || 0

  return (
    <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
      <Card.Body gap={{ base: 4, md: 10 }}>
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
                    onReset={handleReset}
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
            {!discoverCommunitiesLoading &&
              (viewMode === ViewMode.Graph ? (
                <NetworkGraph
                  nodes={nodes}
                  links={links}
                  onNodeClick={handleNodeClick}
                />
              ) : viewMode === ViewMode.Card ? (
                <>
                  <CommunitiesList communities={communities} />
                  {pageInfo && (
                    <Pagination
                      pageInfo={pageInfo}
                      totalCount={totalCount}
                      pageSize={pageSize}
                      onNextPage={pagination.goToNextPage}
                      onPreviousPage={pagination.goToPreviousPage}
                      onPageSizeChange={handlePageSizeChange}
                      pageSizeOptions={[10, 20, 50, 100]}
                    />
                  )}
                </>
              ) : (
                <CommunitiesMap communities={communities} />
              ))}
          </Box>
        </TabNavigationLayout>
      </Card.Body>
    </Card.Root>
  )
}
