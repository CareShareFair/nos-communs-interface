import { Box, HStack, Tag, Text } from '@chakra-ui/react'
import type { CSSProperties } from 'react'
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFire } from 'react-icons/fa'
import { FaBoxArchive } from 'react-icons/fa6'

import { NetworkMyNetworksActionsMenu } from '@/components/molecules/Table/Networks/NetworkMyNetworksActionsMenu'
import {
  GetUserNetworksQueryVariables,
  NetworkCard_NetworkFragment,
  NetworkLogoFragment,
  NetworkMembershipsTable__NetworkFragment,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { NetworkCardPresentation } from './NetworkCardPresentation'

export type NetworkCardNetwork = NetworkCard_NetworkFragment &
  Pick<NetworkMembershipsTable__NetworkFragment, 'currentUserMemberships'>

type NetworkCardProps = {
  network: NetworkCardNetwork
  borderRadius?: number
  /** Stretch to grid row height (Mes réseaux card view). */
  fillHeight?: boolean
  /** When set (e.g. Mes réseaux list query vars), actions menu in card header. */
  listQueryVariables?: GetUserNetworksQueryVariables
}

export const NetworkCard = memo(
  ({
    network,
    borderRadius,
    fillHeight,
    listQueryVariables,
  }: NetworkCardProps) => {
    const { t } = useTranslation()

    const circleNodes = useMemo(
      () =>
        network.circles?.edges
          ?.map((edge) => edge?.node)
          .filter((node): node is NonNullable<typeof node> =>
            Boolean(node?.id)
          ) ?? [],
      [network.circles?.edges]
    )

    const totalCircles = network.circles?.totalCount ?? 0

    const stackedUsers = useMemo(
      () =>
        circleNodes.map((circle) => ({
          id: circle.id,
          fullname: circle.name,
          roles: [] as string[],
          avatar: circle.logo?.contentUrl
            ? { contentUrl: circle.logo.contentUrl }
            : undefined,
        })),
      [circleNodes]
    )

    const otherLabel = useMemo(() => {
      if (totalCircles <= 0) {
        return undefined
      }
      const shown = circleNodes.length
      const others = Math.max(0, totalCircles - shown)
      if (others <= 0) {
        return undefined
      }
      return t('networks.card.communitiesStacked.andXOthers', {
        count: others,
      })
    }, [circleNodes.length, totalCircles, t])

    const headerAddon =
      network.subscription?.plan != null ? (
        <Tag.Root size="sm" colorPalette="orange">
          <Tag.StartElement>
            <FaFire />
          </Tag.StartElement>
          <Tag.Label>{network.subscription.plan.name}</Tag.Label>
        </Tag.Root>
      ) : null

    const disabledRibbon =
      network.deletedAt != null ? (
        <Box
          px={4}
          py={2.5}
          bg="orange.subtle"
          borderBottomWidth="1px"
          borderColor="orange.muted"
        >
          <HStack gap={2} color="orange.fg">
            <FaBoxArchive aria-hidden />
            <Text fontSize="sm" fontWeight="semibold">
              {t('networks.card.disabledRibbon')}
            </Text>
          </HStack>
        </Box>
      ) : null

    const linkStyle: CSSProperties = fillHeight
      ? {
          display: 'block',
          height: '100%',
          minHeight: 0,
          textDecoration: 'none',
        }
      : { textDecoration: 'none' }

    const cardPresentation = (
      <NetworkCardPresentation
        borderRadius={borderRadius}
        title={network.name}
        description={network.description}
        logoNetwork={network as NetworkLogoFragment}
        headerTopBanner={disabledRibbon ?? undefined}
        headerAddon={headerAddon}
        stackedUsers={stackedUsers.length > 0 ? stackedUsers : undefined}
        membershipTotalCount={totalCircles > 0 ? totalCircles : undefined}
        membershipOtherLabel={otherLabel}
        fillHeight={fillHeight}
      />
    )

    if (listQueryVariables == null) {
      return (
        <Link
          to={generatePath(NetworksRoutes.MyShow, {
            slug: network.slug,
          })}
          style={linkStyle}
        >
          {cardPresentation}
        </Link>
      )
    }

    return (
      <Box position="relative" h={fillHeight ? 'full' : undefined}>
        <Link
          to={generatePath(NetworksRoutes.MyShow, {
            slug: network.slug,
          })}
          style={linkStyle}
        >
          {cardPresentation}
        </Link>
        <Box position="absolute" top={3} right={3} zIndex={2}>
          <NetworkMyNetworksActionsMenu
            network={network}
            variables={listQueryVariables}
            withGroup={false}
          />
        </Box>
      </Box>
    )
  }
)
