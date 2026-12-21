import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  PageHeader,
  PageHeaderCentered,
  PageHeaderWithActions01,
  PageHeaderWithActions02,
  PageHeaderWithCallToAction,
  PageHeaderWithForm,
  SectionHeader,
  SectionHeaderWithCallToAction,
} from '../../index'

export const HeadersPage = () => {
  return (
    <div>
      <Container>
        <H1>En-têtes</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Page Header</Heading>
            <PageHeader />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Page Header Centered</Heading>
            <PageHeaderCentered />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Page Header with Actions 01</Heading>
            <PageHeaderWithActions01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Page Header with Actions 02</Heading>
            <PageHeaderWithActions02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Page Header with Call to Action</Heading>
            <PageHeaderWithCallToAction />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Page Header with Form</Heading>
            <PageHeaderWithForm />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Section Header</Heading>
            <SectionHeader />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Section Header with Call to Action</Heading>
            <SectionHeaderWithCallToAction />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
