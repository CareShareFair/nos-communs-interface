import { Box, HStack, Skeleton, Stack, VStack } from '@chakra-ui/react'

import {
  FLEET_ALERT_STACK_PX,
  FLEET_ALERT_THUMB_PX,
} from './fleetSectionConstants'

export const CommunityDashboardFleetSectionSkeleton = () => {
  const stackPx = `${FLEET_ALERT_STACK_PX}px`
  const thumbPx = `${FLEET_ALERT_THUMB_PX}px`

  return (
    <VStack align="stretch" gap={6}>
      <Box>
        <Skeleton height="20px" width="40%" maxW="200px" mb={2} />
        <Stack gap={3}>
          {[0, 1].map((key) => (
            <Box
              key={key}
              borderWidth="1px"
              borderColor="border"
              borderRadius="md"
              px={3}
              py={2}
            >
              <HStack gap={3} align="flex-start" flexWrap="wrap">
                <Skeleton
                  boxSize={stackPx}
                  minW={stackPx}
                  rounded="md"
                  flexShrink={0}
                />
                <Box minW={0} flex="1">
                  <Skeleton
                    height="16px"
                    width={{ base: '85%', md: '55%' }}
                    mb={2}
                  />
                  <Skeleton height="14px" width={{ base: '95%', md: '70%' }} />
                </Box>
                <Skeleton
                  boxSize="32px"
                  rounded="md"
                  flexShrink={0}
                  aria-hidden
                />
              </HStack>
            </Box>
          ))}
        </Stack>
      </Box>
      <Box>
        <Skeleton height="20px" width="35%" maxW="180px" mb={2} />
        <Stack gap={3}>
          <Box
            borderWidth="1px"
            borderColor="border"
            borderRadius="md"
            px={3}
            py={2}
          >
            <VStack align="stretch" gap={3}>
              <HStack gap={3} align="flex-start" w="100%">
                <Skeleton
                  boxSize={thumbPx}
                  minW={thumbPx}
                  rounded="md"
                  flexShrink={0}
                />
                <Box minW={0} flex="1">
                  <Skeleton
                    height="16px"
                    width={{ base: '75%', md: '50%' }}
                    mb={2}
                  />
                  <Skeleton height="12px" width="45%" />
                </Box>
                <Skeleton
                  boxSize="32px"
                  rounded="md"
                  flexShrink={0}
                  aria-hidden
                />
              </HStack>
              <Box
                borderWidth="1px"
                borderColor="border"
                borderRadius="sm"
                w="100%"
                overflow="hidden"
              >
                <Stack gap={0}>
                  {[0, 1].map((row) => (
                    <Box
                      key={row}
                      borderTopWidth={row > 0 ? '1px' : 0}
                      borderTopColor="border"
                      px={3}
                      py={2.5}
                    >
                      <HStack gap={3} align="flex-start">
                        <Skeleton
                          height="16px"
                          width="2.75rem"
                          flexShrink={0}
                        />
                        <VStack align="stretch" gap={1} flex="1" minW={0}>
                          <Skeleton height="14px" width="60%" />
                          <Skeleton height="12px" width="35%" />
                        </VStack>
                      </HStack>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </VStack>
          </Box>
        </Stack>
      </Box>
    </VStack>
  )
}
