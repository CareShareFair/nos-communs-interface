import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  DividerWithButton,
  DividerWithButtonGroup,
  DividerWithIconButton,
  DividerWithText,
} from '../../index'

export const DividersPage = () => {
  return (
    <div>
      <Container>
        <H1>Séparateurs</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Divider with Button</Heading>
            <DividerWithButton />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Divider with Button Group</Heading>
            <DividerWithButtonGroup />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Divider with Icon Button</Heading>
            <DividerWithIconButton />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Divider with Text</Heading>
            <DividerWithText />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
