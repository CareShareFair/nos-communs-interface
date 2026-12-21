import { useQuery } from '@apollo/client/react'
import { Box, Card, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react'
import dynamic from 'next/dynamic'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { SeatsUsageGauge } from '@/components/molecules/Subscription/SeatsUsageGauge'
import { useColorModeValue } from '@/components/ui/color-mode'
import { type BuilderCircle } from '@/components/views/networks/builder/builderCircles'
import type { BuilderGraphNodeTarget } from '@/components/views/networks/builder/NetworkBuilderGraph'
import { NetworkBuilderPanel } from '@/components/views/networks/builder/NetworkBuilderPanel'
import {
  NetworkCommunitiesViewDocument,
  NetworkOrganizationKind,
} from '@/graphql/api/generated'
import { CommunitiesRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Navigate, useNavigate, useParams } from '@/routing'

const NetworkBuilderGraph = dynamic(
  () =>
    import('@/components/views/networks/builder/NetworkBuilderGraph').then(
      (m) => m.NetworkBuilderGraph
    ),
  { ssr: false }
)

const GRAPH_HEIGHT = { base: '480px', md: '660px' }

/** Workspace page managing the communities attached to a network using the Network Builder editor. */
export const NetworkCommunities = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  if (!slug) {
    throw new Error('slug is required')
  }

  const networkIri = useMemo(
    () => generatePath(NetworksRoutes.IRI, { slug }),
    [slug]
  )

  const { error, data, loading, refetch } = useQuery(
    NetworkCommunitiesViewDocument,
    {
      variables: {
        id: networkIri,
      },
    }
  )

  const network = data?.network

  const builderCircles = useMemo<BuilderCircle[]>(() => {
    const nodes =
      network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node)) ?? []

    return nodes.map((node) => ({
      ...node,
      parentIds:
        node.parents?.edges
          ?.map((edge) => edge?.node?.id)
          .filter((id): id is string => Boolean(id)) ?? [],
      childIds:
        node.children?.edges
          ?.map((edge) => edge?.node?.id)
          .filter((id): id is string => Boolean(id)) ?? [],
    }))
  }, [network?.circles?.edges])

  const communitiesCount =
    network?.circles?.totalCount ?? builderCircles.length
  const totalSeats = network?.subscription?.seats

  const handleNodeClick = (node: BuilderGraphNodeTarget) => {
    if (node.type === 'circle' && node.slug) {
      navigate(generatePath(CommunitiesRoutes.Show, { slug: node.slug }))
    } else if (node.type === 'network' && node.slug) {
      navigate(generatePath(NetworksRoutes.MyShow, { slug: node.slug }))
    }
  }

  if (error) {
    return t('global:error')
  }

  if (loading && !network) {
    return <FullScreenLoader />
  }

  if (!network) {
    return t('global:error')
  }

  if (network.deletedAt != null) {
    return (
      <Navigate
        to={generatePath(NetworksRoutes.MyShow, { slug: network.slug })}
        replace
      />
    )
  }

  return (
    <>
      <Meta title={t('networks.edit.communities.title')} />

      <Flex flexDir="column" gap="5">
        <Card.Root
          mb="20"
          rounded="2xl"
          p={{ base: 4, md: 6 }}
          bgColor={cardBgColor}
        >
          <Card.Body gap={6} p="0">
            <Flex
              justify="space-between"
              align={{ base: 'stretch', md: 'center' }}
              direction={{ base: 'column', md: 'row' }}
              gap="4"
            >
              <Stack gap="0.5">
                <Heading size="lg">
                  {t('networks.edit.communities.title')}
                </Heading>
                <Text textStyle="sm" color="fg.muted">
                  {t('networks.edit.communities.subTitle')}
                </Text>
              </Stack>
              <Box minW={{ md: '260px' }}>
                <SeatsUsageGauge
                  usedSeats={communitiesCount}
                  totalSeats={totalSeats}
                />
              </Box>
            </Flex>

            <Grid
              templateColumns={{
                base: '1fr',
                lg: '340px 1fr',
                xl: '360px 1fr',
              }}
              gap={5}
              alignItems="stretch"
            >
              <Box h={{ base: 'auto', lg: GRAPH_HEIGHT.md }} minW={0}>
                <NetworkBuilderPanel
                  network={network}
                  networkIri={networkIri}
                  circles={builderCircles}
                  communitiesCount={communitiesCount}
                  isLocalAuthority={
                    network.organizationKind ===
                    NetworkOrganizationKind.LocalAuthority
                  }
                  onCommunitiesUpdated={refetch}
                  managementDisabled={false}
                />
              </Box>
              <Box minW={0}>
                <NetworkBuilderGraph
                  network={network}
                  circles={builderCircles}
                  communitiesCount={communitiesCount}
                  onNodeClick={handleNodeClick}
                  height={GRAPH_HEIGHT}
                  editable
                  networkIri={networkIri}
                />
              </Box>
            </Grid>
          </Card.Body>
        </Card.Root>
      </Flex>
    </>
  )
}

export const NetworkCommunitiesPage = NetworkCommunities
