import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import { HelpCenterSection01 } from '../../index'

export const HelpCenterPage = () => {
  return (
    <div>
      <Container>
        <H1>Help Center</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Help Center section 01</Heading>
            <HelpCenterSection01 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
