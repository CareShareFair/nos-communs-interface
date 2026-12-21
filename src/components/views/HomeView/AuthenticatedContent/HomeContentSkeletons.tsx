import type { BoxProps } from '@chakra-ui/react'
import {
  AspectRatio,
  Box,
  Card,
  Flex,
  HStack,
  SimpleGrid,
  Stack,
  VStack,
} from '@chakra-ui/react'
import type { ReactNode } from 'react'

import { H2 } from '@/components/atoms/Heading'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Skeleton } from '@/components/ui/skeleton'

function MaterialCarouselCardSkeleton() {
  const cardBg = useColorModeValue('white', 'gray.900')
  return (
    <Box minWidth="300px" overflow="hidden" scrollSnapAlign="start">
      <Card.Root
        maxW="330px"
        mx="auto"
        p={6}
        bg={cardBg}
        boxShadow="2xl"
        rounded="lg"
      >
        <Card.Body p={0} rounded="lg" mt={0} position="relative" height="230px">
          <Skeleton height="230px" width="full" rounded="lg" />
          <Skeleton
            boxSize="90px"
            rounded="full"
            position="absolute"
            top="160px"
            left="50%"
            transform="translateX(-50%)"
          />
        </Card.Body>
        <Stack gap={2} pt={14} pb={2} align="center">
          <Skeleton height="5" width="75%" rounded="md" />
          <Skeleton height="4" width="50%" rounded="md" />
          <Skeleton height="4" width="40%" rounded="md" />
        </Stack>
      </Card.Root>
    </Box>
  )
}

export function LatestMaterialsSectionSkeleton({
  title,
  cardCount = 5,
  sectionMarginY = { base: 8, md: 12 },
}: {
  title: ReactNode
  cardCount?: number
  sectionMarginY?: BoxProps['my']
}) {
  return (
    <Box textAlign="center" my={sectionMarginY}>
      <VStack gap={6}>
        <H2 fontSize={{ base: '2xl', md: '4xl' }}>{title}</H2>
        <Box width="100%" px={{ base: 0, md: 4 }}>
          <Flex
            overflowX="auto"
            gap={4}
            paddingLeft={{ base: 3, sm: '15%' }}
            scrollSnapType="x mandatory"
            css={{ '&::-webkit-scrollbar': { display: 'none' } }}
          >
            <Box
              minWidth={{ base: 3, sm: '15%' }}
              scrollSnapAlign="start"
              aria-hidden
              flexShrink={0}
            />
            {Array.from({ length: cardCount }).map((_, i) => (
              <MaterialCarouselCardSkeleton key={i} />
            ))}
          </Flex>
        </Box>
        <Skeleton height="44px" width="220px" rounded="full" mx="auto" />
      </VStack>
    </Box>
  )
}

function BookingCardSkeleton() {
  const bg = useColorModeValue('gray.100', 'gray.800')
  return (
    <Card.Root overflow="hidden" rounded="2xl" boxShadow="lg" bg={bg} w="full">
      <Card.Header p={0}>
        <AspectRatio ratio={16 / 9}>
          <Skeleton width="full" height="full" rounded="none" />
        </AspectRatio>
      </Card.Header>
      <Stack gap={3} p={4} align="stretch">
        <HStack gap={3}>
          <Skeleton boxSize="10" rounded="full" flexShrink={0} />
          <Stack gap={2} flex={1} align="stretch">
            <Skeleton height="4" width="70%" rounded="md" />
            <Skeleton height="3" width="45%" rounded="md" />
          </Stack>
        </HStack>
        <Skeleton height="3" width="55%" rounded="md" />
        <Skeleton height="3" width="40%" rounded="md" />
        <HStack justify="space-between" pt={1}>
          <Skeleton height="8" width="100px" rounded="md" />
          <Skeleton height="8" width="36px" rounded="md" />
        </HStack>
      </Stack>
    </Card.Root>
  )
}

export function UserBookingsSectionSkeleton({
  title,
  maxItems = 3,
  isMobile,
}: {
  title: ReactNode
  maxItems?: number
  isMobile: boolean | undefined
}) {
  return (
    <Box textAlign="center" my={{ base: 8, md: 12 }}>
      <VStack gap={6}>
        <H2 fontSize={{ base: '2xl', md: '4xl' }}>{title}</H2>
        <HStack gap={2} justify="center" flexWrap="wrap">
          <Skeleton
            height="36px"
            width={{ base: '140px', md: '180px' }}
            rounded="lg"
          />
          <Skeleton
            height="36px"
            width={{ base: '140px', md: '180px' }}
            rounded="lg"
          />
        </HStack>
        {isMobile ? (
          <Box width="100%" px={{ base: 0, md: 4 }}>
            <Flex
              gap={4}
              overflowX="auto"
              pb={2}
              css={{ '&::-webkit-scrollbar': { display: 'none' } }}
            >
              {Array.from({ length: maxItems }).map((_, i) => (
                <Box
                  key={i}
                  minW="85%"
                  maxW="360px"
                  flexShrink={0}
                  ml={i === 0 ? { base: 10, md: 0 } : 0}
                >
                  <BookingCardSkeleton />
                </Box>
              ))}
            </Flex>
          </Box>
        ) : (
          <SimpleGrid
            columns={{ base: 1, md: 2, lg: 3 }}
            gap={4}
            width="100%"
            maxW="1200px"
            mx="auto"
          >
            {Array.from({ length: maxItems }).map((_, i) => (
              <BookingCardSkeleton key={i} />
            ))}
          </SimpleGrid>
        )}
        <Skeleton height="44px" width="240px" rounded="full" mx="auto" />
      </VStack>
    </Box>
  )
}

function CommunityCardSkeleton() {
  const cardBg = useColorModeValue('gray.50', 'gray.800')
  return (
    <Card.Root rounded="2xl" bg={cardBg} overflow="hidden">
      <Box p={5} minH="100px">
        <HStack gap={5} align="center">
          <Skeleton boxSize="14" rounded="full" flexShrink={0} />
          <Stack gap={2} flex={1} align="flex-start">
            <Skeleton height="6" width="65%" rounded="md" />
            <Skeleton height="4" width="32px" rounded="sm" />
          </Stack>
        </HStack>
      </Box>
      <Card.Body pt={0} pb={6} px={6}>
        <HStack gap={2} mb={4}>
          <Skeleton boxSize="8" rounded="full" />
          <Skeleton boxSize="8" rounded="full" />
          <Skeleton boxSize="8" rounded="full" />
          <Skeleton height="4" width="72px" rounded="md" />
        </HStack>
        <Skeleton height="4" width="45%" rounded="md" />
      </Card.Body>
    </Card.Root>
  )
}

export function SuggestedCommunitiesSectionSkeleton({
  title,
  descriptionLines = 2,
  maxItems = 6,
  isMobile,
}: {
  title: ReactNode
  descriptionLines?: number
  maxItems?: number
  isMobile: boolean | undefined
}) {
  return (
    <Box textAlign="center" my={{ base: 8, md: 12 }}>
      <VStack gap={6}>
        <VStack gap={2}>
          <H2 fontSize={{ base: '2xl', md: '4xl' }}>{title}</H2>
          <VStack gap={2} maxW="600px" mx="auto" w="full">
            {Array.from({ length: descriptionLines }).map((_, i) => (
              <Skeleton
                key={i}
                height="4"
                width={i === 0 ? '90%' : '70%'}
                rounded="md"
                mx="auto"
              />
            ))}
          </VStack>
        </VStack>
        {isMobile ? (
          <Box width="100%" maxW="1200px" mx="auto">
            <Flex
              gap={4}
              overflowX="auto"
              pb={2}
              css={{ '&::-webkit-scrollbar': { display: 'none' } }}
            >
              {Array.from({ length: Math.min(maxItems, 4) }).map((_, i) => (
                <Box key={i} minW="88%" maxW="400px" flexShrink={0}>
                  <CommunityCardSkeleton />
                </Box>
              ))}
            </Flex>
          </Box>
        ) : (
          <SimpleGrid
            columns={{ base: 1, md: 2, lg: 3 }}
            gap={4}
            width="100%"
            maxW="1200px"
            mx="auto"
          >
            {Array.from({ length: maxItems }).map((_, i) => (
              <CommunityCardSkeleton key={i} />
            ))}
          </SimpleGrid>
        )}
        <Skeleton height="44px" width="200px" rounded="full" mx="auto" />
      </VStack>
    </Box>
  )
}
