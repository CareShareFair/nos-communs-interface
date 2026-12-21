import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import { FeedWithComments01, FeedWithUpvote01 } from '../../index'

export const FeedsPage = () => {
  return (
    <div>
      <Container>
        <H1>Flux</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Feed with Comments 01</Heading>
            <FeedWithComments01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feed with Upvote 01</Heading>
            <FeedWithUpvote01 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
