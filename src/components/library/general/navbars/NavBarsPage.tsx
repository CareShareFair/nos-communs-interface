import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  NavbarIsland,
  NavbarMultiLevel,
  NavbarWithCallToAction,
  NavbarWithCenteredSearch,
  NavbarWithSearch,
} from '../../index'

export const NavBarsPage = () => {
  return (
    <div>
      <Container>
        <H1>NavBars</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Navbar Island</Heading>
            <NavbarIsland />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Navbar multi level</Heading>
            <NavbarMultiLevel />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Navbar with call to action</Heading>
            <NavbarWithCallToAction />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Navbar with centered search</Heading>
            <NavbarWithCenteredSearch />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Navbar with search</Heading>
            <NavbarWithSearch />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
