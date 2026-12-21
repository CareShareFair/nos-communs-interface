import { Flex, Stack, Text } from '@chakra-ui/react'
import { type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import { Tooltip } from '@/components/ui/tooltip'
import type { NetworkLogoFragment } from '@/graphql/api/generated'

import { initials, KIND_COLORS, NETWORK_NODE_SIZE } from './networkGraphUtils'

type Props = {
  network: NetworkLogoFragment
  communitiesCount: number
  /** Centre of the node in graph coordinates. */
  x: number
  y: number
  onPointerDown: (event: PointerEvent<HTMLElement>) => void
  onClick: () => void
}

/** The network itself, the yellow hub of the graph. */
export const NetworkGraphNode = ({
  network,
  communitiesCount,
  x,
  y,
  onPointerDown,
  onClick,
}: Props) => {
  const { t } = useTranslation()
  const subtitle = t('networks.show.builder.networkSubtitle', {
    count: communitiesCount,
  })
  return (
    <Tooltip
      content={
        <Stack gap="0.5" maxW="280px" py="0.5">
          <Text fontWeight="bold" fontSize="xs" lineHeight="1.3">
            {network.name}
          </Text>
          <Text fontSize="xs" opacity={0.85}>
            {subtitle}
          </Text>
        </Stack>
      }
      showArrow
      openDelay={180}
      closeDelay={60}
      positioning={{ placement: 'top' }}
    >
      <Flex
        as="button"
        data-graph-node
        position="absolute"
        top={0}
        left={0}
        w={`${NETWORK_NODE_SIZE.width}px`}
        h={`${NETWORK_NODE_SIZE.height}px`}
        style={{
          transform: `translate(${x - NETWORK_NODE_SIZE.width / 2}px, ${y - NETWORK_NODE_SIZE.height / 2}px)`,
        }}
        align="center"
        gap={3}
        px={3.5}
        rounded="18px"
        bg={KIND_COLORS.network}
        color="#131720"
        textAlign="left"
        boxShadow="0 10px 24px -12px rgba(29,35,48,.45)"
        cursor="pointer"
        _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500' }}
        onPointerDown={onPointerDown}
        onClick={onClick}
      >
        {network.squareIcon?.contentUrl ? (
          <NetworkLogo
            network={network}
            boxSize="38px"
            shape="rounded"
            flexShrink={0}
            boxShadow="none"
          />
        ) : (
          <Flex
            boxSize="38px"
            flexShrink={0}
            align="center"
            justify="center"
            rounded="11px"
            bg="#131720"
            color={KIND_COLORS.network}
            fontWeight="extrabold"
            fontSize="sm"
          >
            {initials(network.name)}
          </Flex>
        )}
        <Flex direction="column" minW={0}>
          <Text fontWeight="bold" fontSize="md" lineHeight="1.1" truncate>
            {network.name}
          </Text>
          <Text fontSize="xs" fontWeight="semibold" opacity={0.75}>
            {subtitle}
          </Text>
        </Flex>
      </Flex>
    </Tooltip>
  )
}
