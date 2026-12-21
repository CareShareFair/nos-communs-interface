import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  Feature01,
  Feature02,
  Feature03,
  Feature04,
  Feature05,
  Feature06,
  Feature07,
  Feature08,
  Feature10,
  FeatureBentoGrid01,
  FeatureBentoGrid02,
} from '../../index'

export const FeaturePage = () => {
  return (
    <div>
      <Container>
        <H1>Partage</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Feature 01</Heading>
            <Feature01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 02</Heading>
            <Feature02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 03</Heading>
            <Feature03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 04</Heading>
            <Feature04 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 05</Heading>
            <Feature05 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 06</Heading>
            <Feature06 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 07</Heading>
            <Feature07 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 08</Heading>
            <Feature08 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature 10</Heading>
            <Feature10 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature Bento Grid 01</Heading>
            <FeatureBentoGrid01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Feature Bento Grid 02</Heading>
            <FeatureBentoGrid02 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
