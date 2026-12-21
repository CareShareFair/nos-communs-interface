import { useQuery } from '@apollo/client/react'
import { Box, Flex, HStack, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronRight, LuClock } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Tag } from '@/components/ui/tag'
import { PendingCommunityRequestsDocument } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

const TITLE_ID = 'pending-community-requests-title'

/**
 * Lists the communities the current user has requested to join (memberships
 * still pending). Shown on the connected home and above the discover list on the
 * no-community search view, mirroring the related-bookings section on a material
 * page.
 *
 * The auth user only carries active memberships, so the pending ones are asked
 * for here; `cache-and-network` picks up a request sent since the last visit.
 */
export const PendingCommunityRequestsSection = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const bgColor = useColorModeValue('gray.50', 'gray.900')
  const borderColor = useColorModeValue('gray.200', 'gray.700')
  const hoverBg = useColorModeValue('white', 'gray.800')

  const { data } = useQuery(PendingCommunityRequestsDocument, {
    fetchPolicy: 'cache-and-network',
    skip: !auth.user,
  })

  const pendingCircles = useMemo(
    () =>
      (data?.currentUser?.circleMemberships?.edges ?? [])
        .map((edge) => edge?.node?.circle)
        .filter((circle): circle is NonNullable<typeof circle> => !!circle),
    [data]
  )

  if (pendingCircles.length === 0) {
    return null
  }

  return (
    <Box
      as="section"
      aria-labelledby={TITLE_ID}
      mb={6}
      mx="auto"
      w="full"
      maxW="640px"
      rounded="2xl"
      border="1px solid"
      borderColor={borderColor}
      bg={bgColor}
      overflow="hidden"
    >
      <Flex
        px={4}
        py={3}
        align="center"
        gap={3}
        borderBottom="1px solid"
        borderColor={borderColor}
      >
        <LuClock size={18} />
        <Text id={TITLE_ID} fontWeight="semibold" fontSize="sm" flex={1}>
          {t('pooling.search.pendingRequests.title')}
        </Text>
        <Box
          bg="brand.solid"
          color="brand.contrast"
          rounded="full"
          px={2}
          py="1px"
          fontSize="xs"
          fontWeight="bold"
          lineHeight={1.4}
        >
          {pendingCircles.length}
        </Box>
      </Flex>

      <Text px={4} pt={3} fontSize="xs" color="fg.muted">
        {t('pooling.search.pendingRequests.hint', {
          context: auth.user?.gender,
        })}
      </Text>

      <Box py={2}>
        {pendingCircles.map((circle) => (
          <Link
            key={circle.id}
            to={generatePath(CommunitiesRoutes.Show, { slug: circle.slug })}
            style={{
              display: 'block',
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <HStack
              gap={3}
              px={3}
              py={1.5}
              rounded="md"
              _hover={{ bg: hoverBg }}
              cursor="pointer"
              transition="background 0.15s"
            >
              <Box w="2" h="2" rounded="full" bg="orange.400" flexShrink={0} />

              <CircleLogo
                circle={circle}
                size="sm"
                w="8"
                h="8"
                flexShrink={0}
              />

              <HStack gap={1.5} flex={1} minW={0} overflow="hidden">
                <Text
                  fontWeight="semibold"
                  fontSize="sm"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  whiteSpace="nowrap"
                  flexShrink={1}
                >
                  {circle.name}
                </Text>
                {circle.city && (
                  <Text fontSize="xs" color="fg.muted" flexShrink={0}>
                    · {circle.city}
                  </Text>
                )}
              </HStack>

              <HStack gap={2} flexShrink={0}>
                <Tag colorPalette="orange" size="sm" fontWeight="semibold">
                  {t('pooling.search.pendingRequests.status')}
                </Tag>
                <Box color="brand.fg">
                  <LuChevronRight size={16} />
                </Box>
              </HStack>
            </HStack>
          </Link>
        ))}
      </Box>
    </Box>
  )
}
