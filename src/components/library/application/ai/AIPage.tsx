import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  AiPromptWithAction01,
  AiPromptWithAction02,
  AiPromptWithActionCentered,
  AiStudioPlayground,
} from '../../index'

export const AIPage = () => {
  return (
    <div>
      <Container>
        <H1>Intelligence Artificielle</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">AI Prompt with Action 01</Heading>
            <AiPromptWithAction01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">AI Prompt with Action 02</Heading>
            <AiPromptWithAction02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">AI Prompt with Action Centered</Heading>
            <AiPromptWithActionCentered />
          </Stack>
          <Stack gap="4">
            <Heading size="md">AI Studio Playground</Heading>
            <AiStudioPlayground />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
