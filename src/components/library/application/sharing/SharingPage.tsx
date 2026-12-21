import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  Sharing00,
  Sharing01,
  Sharing02,
  Sharing03,
  Sharing04,
  Sharing05,
} from '../../index'

export const SharingPage = () => {
  return (
    <div>
      <Container>
        <H1>Partage</H1>
      </Container>
      <Container maxW="700px" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Sharing 00</Heading>
            <Sharing00 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Sharing 01</Heading>
            <Sharing01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Sharing 02</Heading>
            <Sharing02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Sharing 03</Heading>
            <Sharing03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Sharing 04</Heading>
            <Sharing04 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Sharing 05</Heading>
            <Sharing05 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
