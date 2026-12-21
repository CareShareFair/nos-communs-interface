import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import { Charts00, Charts01, Charts02, Charts03, Charts04 } from '../../index'

export const ChartsPage = () => {
  return (
    <div>
      <Container>
        <H1>Graphiques</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Charts 00</Heading>
            <Charts00 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Charts 01</Heading>
            <Charts01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Charts 02</Heading>
            <Charts02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Charts 03</Heading>
            <Charts03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Charts 04</Heading>
            <Charts04 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
