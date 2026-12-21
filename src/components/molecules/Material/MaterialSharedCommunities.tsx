import { ApolloClient } from '@apollo/client'
import { useApolloClient } from '@apollo/client/react'
import { Box, Flex, HStack, Text } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiChevronDown, FiChevronUp, FiShare2 } from 'react-icons/fi'

import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { CommunityIcon } from '@/components/atoms/Logo/CommunityIcon'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  MaterialPricingFragment,
  ShowMaterial_MainOwnerCircleDocument,
  ShowMaterial_MainOwnerCircleQuery,
  ShowMaterial_MainOwnerCircleQueryVariables,
} from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

interface MaterialSharedCommunitiesProps {
  pricings?: {
    edges?: Array<{
      node?: MaterialPricingFragment | null
    } | null> | null
  } | null
}

type PricingCircle = NonNullable<MaterialPricingFragment['circle']>

interface CircleInfo {
  id: string
  slug: string
  name: string
  logo?: { contentUrl?: string | null } | null
  insuranceCertificateDocument?: {
    validatedAt?: string | null
    expiresAt?: string | null
  } | null
}

function circleIriFromPricingCircle(c: PricingCircle): string {
  if (c.id?.startsWith('/circles/')) {
    return c.id
  }
  if (c.slug) {
    return `/circles/${c.slug}`
  }
  return `/circles/${c.id}`
}

function circleInfoFromPricingCircle(c: PricingCircle): CircleInfo {
  return {
    id: c.id || '',
    slug: c.slug || '',
    name: c.name || '',
    logo: null,
    insuranceCertificateDocument: c.insuranceCertificateDocument ?? null,
  }
}

function pricingFetchKey(
  pricings: MaterialSharedCommunitiesProps['pricings']
): string {
  return (
    pricings?.edges
      ?.map((edge) => {
        const p = edge?.node
        if (!p?.enabled || !p?.circle) {
          return ''
        }
        return circleIriFromPricingCircle(p.circle)
      })
      .filter(Boolean)
      .sort()
      .join('|') ?? ''
  )
}

function readMainOwnerCircleFromCache(
  apollo: ApolloClient,
  iri: string
): ShowMaterial_MainOwnerCircleQuery['circle'] | null {
  try {
    const data = apollo.readQuery<
      ShowMaterial_MainOwnerCircleQuery,
      ShowMaterial_MainOwnerCircleQueryVariables
    >({
      query: ShowMaterial_MainOwnerCircleDocument,
      variables: { id: iri },
    })
    const c = data?.circle
    if (c?.id && c.slug && c.name) {
      return c
    }
  } catch {
    // miss or incomplete field data for this query shape
  }
  return null
}

export const MaterialSharedCommunities = ({
  pricings,
}: MaterialSharedCommunitiesProps) => {
  const { t } = useTranslation()
  const client = useApolloClient()
  const [circles, setCircles] = useState<CircleInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [isExpanded, setIsExpanded] = useState(false)
  const borderColor = useColorModeValue('#eee', '#444')
  const bgColor = useColorModeValue('white', 'gray.700')

  /** Stable key: avoids refetching when `pricings` is a new Apollo reference with the same data. */
  const fetchKey = pricingFetchKey(pricings)

  useEffect(() => {
    const fetchCircles = async () => {
      setLoading(true)

      try {
        const circlesFromPricings =
          pricings?.edges
            ?.map((edge) => edge?.node)
            .filter((p): p is MaterialPricingFragment =>
              Boolean(p?.enabled && p?.circle)
            )
            .map((p) => p.circle as PricingCircle) ?? []

        if (circlesFromPricings.length === 0) {
          setCircles([])
          return
        }

        const circleIRIs = circlesFromPricings.map(circleIriFromPricingCircle)

        const circlePromises = circleIRIs.map(async (iri, index) => {
          const circleFromPricing = circlesFromPricings[index]

          try {
            const fromCache = readMainOwnerCircleFromCache(client, iri)
            const circle =
              fromCache ??
              (
                await client.query<
                  ShowMaterial_MainOwnerCircleQuery,
                  ShowMaterial_MainOwnerCircleQueryVariables
                >({
                  query: ShowMaterial_MainOwnerCircleDocument,
                  variables: { id: iri },
                  fetchPolicy: 'cache-first',
                })
              ).data?.circle

            if (!circle) {
              return circleInfoFromPricingCircle(circleFromPricing)
            }

            return {
              id: circle.id,
              slug: circle.slug,
              name: circle.name,
              logo: circle.logo || null,
              insuranceCertificateDocument:
                circle.insuranceCertificateDocument ?? null,
            }
          } catch {
            return circleInfoFromPricingCircle(circleFromPricing)
          }
        })

        const fetchedCircles = await Promise.all(circlePromises)

        const uniqueCircles = Array.from(
          new Map(fetchedCircles.map((c) => [c.id, c])).values()
        )

        setCircles(uniqueCircles)
      } catch {
        setCircles([])
      } finally {
        setLoading(false)
      }
    }

    if (pricings?.edges && pricings.edges.length > 0) {
      void fetchCircles()
    } else {
      setCircles([])
      setLoading(false)
    }
  }, [fetchKey, client])

  if (loading || circles.length === 0) {
    return null
  }

  const displayedCircles = isExpanded ? circles : circles.slice(0, 3)
  const hasMore = circles.length > 3

  return (
    <Box p={4} bg="gray.50" _dark={{ bg: 'gray.900' }} borderRadius="lg">
      <HStack
        mb={3}
        justifyContent="space-between"
        cursor={hasMore ? 'pointer' : 'default'}
        onClick={hasMore ? () => setIsExpanded(!isExpanded) : undefined}
        _hover={hasMore ? { opacity: 0.8 } : undefined}
      >
        <HStack gap={2}>
          <FiShare2 size={16} />
          <Text
            fontSize="sm"
            fontWeight="semibold"
            color="gray.600"
            _dark={{ color: 'gray.400' }}
          >
            {t('pooling.show.sharedCommunities.title', {
              count: circles.length,
            })}
          </Text>
        </HStack>
        {hasMore && (isExpanded ? <FiChevronUp /> : <FiChevronDown />)}
      </HStack>
      <Box
        maxH={isExpanded ? '250px' : 'auto'}
        overflowY={isExpanded ? 'auto' : 'visible'}
        pr={isExpanded ? 1 : 0}
        css={{
          '&::-webkit-scrollbar': { width: '4px' },
          '&::-webkit-scrollbar-track': { background: 'transparent' },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgba(0,0,0,0.1)',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb:hover': { background: 'rgba(0,0,0,0.2)' },
        }}
      >
        <Flex gap={2} flexWrap="wrap">
          {displayedCircles.map((circle) => (
            <Link
              key={circle.id}
              to={generatePath(CommunitiesRoutes.Show, {
                slug: circle.slug,
              })}
              style={{ textDecoration: 'none' }}
            >
              <HStack
                gap={2}
                p={2}
                borderRadius="md"
                bg="white"
                _dark={{ bg: 'gray.800' }}
                borderLeft="4px solid"
                borderLeftColor="brand.400"
                cursor="pointer"
                transition="all 0.2s"
                _hover={{
                  bg: 'gray.100',
                  _dark: { bg: 'gray.700' },
                  transform: 'translateX(4px)',
                  borderLeftColor: 'blue.500',
                }}
              >
                <Avatar
                  src={circle.logo?.contentUrl || undefined}
                  icon={<CommunityIcon width={16} height={16} />}
                  border={`1px solid ${borderColor}`}
                  boxShadow="sm"
                  bg={bgColor}
                  name={circle.name}
                  title={circle.name}
                  size="xs"
                />
                <HStack gap={1} alignItems="center">
                  <Text
                    fontSize="sm"
                    fontWeight="medium"
                    color="gray.700"
                    _dark={{ color: 'gray.200' }}
                    _hover={{ color: 'blue.600', _dark: { color: 'blue.400' } }}
                  >
                    {circle.name}
                  </Text>
                  <InsuranceCertificateBadge
                    insuranceCertificate={circle.insuranceCertificateDocument}
                    size="1em"
                  />
                </HStack>
              </HStack>
            </Link>
          ))}
        </Flex>
      </Box>
    </Box>
  )
}
