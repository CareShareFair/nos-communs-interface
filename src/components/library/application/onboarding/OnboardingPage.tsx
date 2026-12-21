import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  OnboardingSimple01,
  OnboardingSimple02,
  OnboardingSimple03,
  OnboardingWithChecklist,
  OnboardingWithImage01,
  OnboardingWithImage02,
  OnboardingWithImage03,
  OnboardingWithImage04,
  OnboardingWithVideo,
  OnboardingWorkspace01,
  OnboardingWorkspace02,
  OnboardingWorkspace03,
  OnboardingWorkspace04,
  OnboardingWorkspace05,
} from '../../index'

export const OnboardingPage = () => {
  return (
    <div>
      <Container>
        <H1>Onboarding</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Onboarding Simple 01</Heading>
            <OnboardingSimple01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Simple 02</Heading>
            <OnboardingSimple02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Simple 03</Heading>
            <OnboardingSimple03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding with Checklist</Heading>
            <OnboardingWithChecklist />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding with Image 01</Heading>
            <OnboardingWithImage01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding with Image 02</Heading>
            <OnboardingWithImage02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding with Image 03</Heading>
            <OnboardingWithImage03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding with Image 04</Heading>
            <OnboardingWithImage04 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding with Video</Heading>
            <OnboardingWithVideo />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Workspace 01</Heading>
            <OnboardingWorkspace01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Workspace 02</Heading>
            <OnboardingWorkspace02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Workspace 03</Heading>
            <OnboardingWorkspace03 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Workspace 04</Heading>
            <OnboardingWorkspace04 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Onboarding Workspace 05</Heading>
            <OnboardingWorkspace05 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
