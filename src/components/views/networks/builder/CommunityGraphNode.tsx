import { Box, chakra, Flex, Stack, Text } from '@chakra-ui/react'
import { memo, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Tooltip } from '@/components/ui/tooltip'

import { type BuilderCircle, useCommunityKindLabel } from './builderCircles'
import { LinkHandles } from './LinkHandles'
import {
  communityNodeSize,
  initials,
  KIND_COLORS,
  kindFromType,
} from './networkGraphUtils'

type Props = {
  circle: BuilderCircle
  /** Centre of the node in graph coordinates. */
  x: number
  y: number
  /** CSS animation played when the node mounts (new communities only). */
  animation?: string
  /** Drop target of a link being drawn: valid (blue ring) or refused (red ring). */
  linkTarget?: 'valid' | 'invalid' | null
  /** Shows the link handles on hover; called when one is pressed. */
  onLinkStart?: (event: PointerEvent<HTMLElement>) => void
  /** Number of descendant communities under this node (shows an expand/collapse pill when > 0). */
  childrenCount?: number
  expanded?: boolean
  onToggleExpand?: () => void
  onPointerDown: (event: PointerEvent<HTMLElement>) => void
  onClick: () => void
}

const LINK_RING = {
  valid: '0 0 0 3px var(--chakra-colors-blue-500)',
  invalid: '0 0 0 3px var(--chakra-colors-red-500)',
} as const

/** Community card on the network graph: avatar (or green dot for associations), name, kind. */
export const CommunityGraphNode = memo(
  ({
    circle,
    x,
    y,
    animation,
    linkTarget,
    onLinkStart,
    childrenCount = 0,
    expanded = false,
    onToggleExpand,
    onPointerDown,
    onClick,
  }: Props) => {
    const { t, i18n } = useTranslation()
    const kindLabel = useCommunityKindLabel()
    const kind = kindFromType(circle.type)
    const { width, height } = communityNodeSize(circle.name)
    const resolvedKind = kindLabel(circle)

    const tooltipContent = (
      <Stack gap="0.5" maxW="260px" py="0.5">
        <Text fontWeight="bold" fontSize="xs" lineHeight="1.3">
          {circle.name}
        </Text>
        {(resolvedKind ||
          (circle.address && circle.address !== circle.name)) && (
          <Text fontSize="xs" opacity={0.85}>
            {[
              resolvedKind,
              circle.address && circle.address !== circle.name
                ? circle.address
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}
        {typeof circle.population === 'number' && circle.population > 0 && (
          <Text fontSize="2xs" opacity={0.75}>
            {new Intl.NumberFormat(i18n.language).format(circle.population)}{' '}
            hab.
          </Text>
        )}
        {childrenCount > 0 && (
          <Text fontSize="2xs" fontWeight="medium" opacity={0.9}>
            {t('networks.show.builder.networkSubtitle', {
              count: childrenCount,
            })}
          </Text>
        )}
      </Stack>
    )

    return (
      <Box
        // _groupHover needs the class (role="group" is not enough in Chakra v3).
        className="group"
        position="absolute"
        top={0}
        left={0}
        data-node-id={circle.id}
        style={{
          transform: `translate(${x - width / 2}px, ${y - height / 2}px)`,
        }}
      >
        <Tooltip
          content={tooltipContent}
          showArrow
          openDelay={180}
          closeDelay={60}
          positioning={{ placement: 'top' }}
        >
          <Flex
            as="button"
            data-graph-node
            w={`${width}px`}
            h={`${height}px`}
            align="center"
            gap={2}
            px={2}
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border"
            rounded="14px"
            textAlign="left"
            cursor="pointer"
            boxShadow={linkTarget ? LINK_RING[linkTarget] : 'sm'}
            transition="box-shadow 0.2s"
            _hover={linkTarget ? undefined : { boxShadow: 'md' }}
            _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500' }}
            animation={animation}
            onPointerDown={onPointerDown}
            onClick={onClick}
          >
            {kind === 'association' ? (
              <Box
                boxSize="8px"
                flexShrink={0}
                rounded="full"
                bg={KIND_COLORS.association}
                mx={1}
              />
            ) : circle.logo?.contentUrl ? (
              <CircleLogo
                circle={circle}
                boxSize="28px"
                shape="rounded"
                flexShrink={0}
                boxShadow="none"
              />
            ) : (
              <Flex
                boxSize="28px"
                flexShrink={0}
                align="center"
                justify="center"
                rounded="8px"
                bg={KIND_COLORS[kind]}
                color="white"
                fontSize="10px"
                fontWeight="extrabold"
              >
                {initials(circle.name)}
              </Flex>
            )}
            <Flex direction="column" minW={0}>
              <Text fontWeight="bold" fontSize="sm" lineHeight="1.15" truncate>
                {circle.name}
              </Text>
              {resolvedKind && (
                <Text fontSize="xs" color="fg.muted" truncate>
                  {resolvedKind}
                </Text>
              )}
            </Flex>
          </Flex>
        </Tooltip>
        {childrenCount > 0 && onToggleExpand && (
          <chakra.button
            type="button"
            data-graph-node
            position="absolute"
            left="50%"
            bottom="-11px"
            transform="translateX(-50%)"
            px={expanded ? '2' : '2.5'}
            h="20px"
            rounded="full"
            bg={expanded ? 'bg.panel' : KIND_COLORS[kind]}
            color={expanded ? 'fg' : 'white'}
            borderWidth="1.5px"
            borderColor={expanded ? KIND_COLORS[kind] : 'bg.panel'}
            fontSize="10px"
            fontWeight="bold"
            lineHeight="1"
            display="flex"
            alignItems="center"
            justifyContent="center"
            gap="1"
            cursor="pointer"
            boxShadow="sm"
            zIndex={2}
            _hover={{ transform: 'translateX(-50%) scale(1.06)' }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              onToggleExpand()
            }}
          >
            {expanded ? '−' : `+ ${childrenCount}`}
          </chakra.button>
        )}
        {onLinkStart && <LinkHandles onPointerDown={onLinkStart} />}
      </Box>
    )
  }
)

CommunityGraphNode.displayName = 'CommunityGraphNode'
