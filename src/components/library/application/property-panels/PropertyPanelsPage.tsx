import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  PropertyPanel00,
  PropertyPanel01,
  PropertyPanel02,
  PropertyPanel03,
} from '../../index'

export const PropertyPanelsPage = () => {
  return (
    <div>
      <Container>
        <H1>Panneaux de Propriétés</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Property Panel 00</Heading>
            <PropertyPanel00 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Property Panel 01</Heading>
            <PropertyPanel01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Property Panel 02</Heading>
            <PropertyPanel02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Property Panel 03</Heading>
            <PropertyPanel03 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
