import { Box, Flex, Image, Text } from '@chakra-ui/react'
import { LuPackage } from 'react-icons/lu'

import type { ResultBadge } from './resultRow'

type Translate = (key: string, options?: Record<string, unknown>) => string

/** Text of a result badge. */
export const resultBadgeLabel = (
  badge: ResultBadge | null,
  t: Translate
): string | null => {
  switch (badge?.kind) {
    case 'own':
      return t('pooling.search.v2.result.mine')
    case 'coManaged':
      return t('pooling.search.v2.result.coManaged')
    case 'community':
      return badge.name
    default:
      return null
  }
}

/** "Yours" and "co-managed" stand out (theme tokens only); the community stays neutral. */
const BADGE_TONES: Record<ResultBadge['kind'], { bg: string; color: string }> =
  {
    own: { bg: 'brand.solid', color: 'brand.contrast' },
    coManaged: { bg: 'blue.solid', color: 'blue.contrast' },
    community: { bg: 'bg.panel', color: 'fg' },
  }

type Props = {
  picture: string | null
  badge: ResultBadge | null
  /** Text of `badge` (`resultBadgeLabel`). */
  label: string | null
}

/**
 * The square picture of a result row (a package icon without one) and its badge. Hidden from
 * assistive technologies: the row's name says the badge. Last in the row's markup, first
 * column on screen.
 */
export const ResultThumbnail = ({ picture, badge, label }: Props) => (
  <Box
    as="span"
    aria-hidden
    gridColumn="1"
    gridRow="1"
    position="relative"
    display="block"
    boxSize="96px"
    rounded="xl"
    overflow="hidden"
    bg="bg.muted"
  >
    {picture ? (
      <Image
        src={picture}
        alt=""
        boxSize="full"
        objectFit="cover"
        loading="lazy"
      />
    ) : (
      <Flex
        as="span"
        boxSize="full"
        align="center"
        justify="center"
        color="fg.subtle"
        aria-hidden
      >
        <LuPackage size={32} />
      </Flex>
    )}
    {badge && label && (
      <Text
        as="span"
        data-testid="result-badge"
        data-kind={badge.kind}
        position="absolute"
        top={1.5}
        insetStart={1.5}
        maxW="calc(100% - 12px)"
        textStyle="2xs"
        fontWeight="bold"
        lineHeight="1.4"
        lineClamp={2}
        rounded="lg"
        px={2}
        py={0.5}
        {...BADGE_TONES[badge.kind]}
        aria-hidden
      >
        {label}
      </Text>
    )}
  </Box>
)
