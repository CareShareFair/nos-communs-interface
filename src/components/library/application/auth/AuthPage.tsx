import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  LoginWithEmailAndPassword01,
  LoginWithEmailAndPassword02,
  LoginWithEmailAndPassword03,
  LoginWithOtp01,
  SocialLoginWithEmail01,
  SocialLoginWithEmail02,
  SocialLoginWithEmail03,
  SocialLoginWithEmail04,
  Web3LoginWithEmail01,
  WorkspaceLogin01,
} from '../../index'

export const AuthPage = () => {
  return (
    <div>
      <Container>
        <H1>Authentification</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Login with Email and Password 01</Heading>
            <LoginWithEmailAndPassword01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Login with Email and Password 02</Heading>
            <LoginWithEmailAndPassword02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Login with Email and Password 03</Heading>
            <LoginWithEmailAndPassword03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Login with OTP 01</Heading>
            <LoginWithOtp01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Social Login with Email 01</Heading>
            <SocialLoginWithEmail01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Social Login with Email 02</Heading>
            <SocialLoginWithEmail02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Social Login with Email 03</Heading>
            <SocialLoginWithEmail03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Social Login with Email 04</Heading>
            <SocialLoginWithEmail04 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Web3 Login with Email 01</Heading>
            <Web3LoginWithEmail01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Workspace Login 01</Heading>
            <WorkspaceLogin01 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
