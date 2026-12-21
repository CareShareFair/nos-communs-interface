import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  Profile01,
  Profile02,
  Profile03,
  Profile04,
  Profile05,
  Profile06,
  Profile07,
  Profile08,
} from '../../index'

export const ProfilesPage = () => {
  return (
    <div>
      <Container>
        <H1>Profils</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Profile 01</Heading>
            <Profile01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 02</Heading>
            <Profile02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 03</Heading>
            <Profile03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 04</Heading>
            <Profile04 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 05</Heading>
            <Profile05 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 06</Heading>
            <Profile06 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 07</Heading>
            <Profile07 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Profile 08</Heading>
            <Profile08 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
