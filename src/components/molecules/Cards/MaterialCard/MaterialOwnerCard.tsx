import { Card, Flex, Skeleton } from '@chakra-ui/react'
import { ReactNode, useEffect, useState } from 'react'

import {
  CommunityCard,
  NetworkSummary,
} from '@/components/molecules/Cards/CommunityCard/CommunityCard'
import { useColorModeValue } from '@/components/ui/color-mode'
import { MaterialOwnerCard_CircleFragment } from '@/graphql/api/generated'

import { UserCard } from '../UserCard/UserCard'
import { getMainOwnerFromId } from './getMainOwnerFromIRI'
import { isMainOwnerCircle, isMainOwnerUser } from './types'

export type MaterialOwnerCirclePrefetch = {
  loading: boolean
  circle: MaterialOwnerCard_CircleFragment | null | undefined
}

type Props = {
  mainOwnerId: string
  /** Reserved (e.g. mobile layout); CommunityCard uses numeric radius from theme. */
  borderRadius?: string
  /** When set, circle owners reuse parent's ShowMaterial_MainOwnerCircle query (no duplicate fetch). */
  mainOwnerCirclePrefetch?: MaterialOwnerCirclePrefetch
  /** Networks the circle belongs to — passed through to CommunityCard network strip. */
  networks?: NetworkSummary[]
}

const MaterialOwnerCardSkeleton = () => {
  const colorModeBG = useColorModeValue('gray.50', 'gray.800')

  return (
    <Card.Root p={5} bg={colorModeBG}>
      <Card.Body>
        <Flex direction="column" alignItems="center" gap={3}>
          <Skeleton borderRadius="full" boxSize="80px" mb={4} />
          <Skeleton height="24px" width="60%" />
          <Skeleton height="20px" width="40%" />
          <Flex gap={2} mt={6}>
            <Skeleton height="24px" width="80px" borderRadius="md" />
            <Skeleton height="24px" width="80px" borderRadius="md" />
          </Flex>
          <Flex gap={4} mt={8}>
            <Skeleton height="32px" width="100px" borderRadius="md" />
            <Skeleton height="32px" width="100px" borderRadius="md" />
          </Flex>
        </Flex>
      </Card.Body>
    </Card.Root>
  )
}

/** User owners, or circle owners without / failed parent prefetch — fetches via getMainOwnerFromId. */
function MaterialOwnerCardLazy({
  mainOwnerId,
  networks,
}: {
  mainOwnerId: string
  networks?: NetworkSummary[]
}) {
  const [card, setCard] = useState<ReactNode>(<MaterialOwnerCardSkeleton />)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getMainOwnerFromId(mainOwnerId)
      .then((mainOwner) => {
        if (mainOwner && isMainOwnerUser(mainOwner)) {
          setCard(<UserCard user={mainOwner} />)
        } else if (mainOwner && isMainOwnerCircle(mainOwner)) {
          setCard(<CommunityCard circle={mainOwner} networks={networks} />)
        }
      })
      .finally(() => {
        setLoading(false)
      })
  }, [mainOwnerId, networks])

  if (loading) {
    return <MaterialOwnerCardSkeleton />
  }

  return card
}

export const MaterialOwnerCard = ({
  mainOwnerId,
  borderRadius: _borderRadius,
  mainOwnerCirclePrefetch,
  networks,
}: Props) => {
  const isCircleOwner = mainOwnerId.startsWith('/circles/')

  // Keep showing the real card during background refetches — `loading` is often true again
  // while data is still in the cache, which was replacing the whole block with a skeleton.
  if (
    isCircleOwner &&
    mainOwnerCirclePrefetch?.circle &&
    isMainOwnerCircle(mainOwnerCirclePrefetch.circle)
  ) {
    return (
      <CommunityCard
        circle={mainOwnerCirclePrefetch.circle}
        networks={networks}
      />
    )
  }

  if (isCircleOwner && mainOwnerCirclePrefetch?.loading) {
    return <MaterialOwnerCardSkeleton />
  }

  return <MaterialOwnerCardLazy mainOwnerId={mainOwnerId} networks={networks} />
}
