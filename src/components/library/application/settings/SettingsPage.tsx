import { Container, Heading, Stack, VStack } from '@chakra-ui/react'

import { H1 } from '@/components/atoms/Heading'

import {
  SettingAuthentication,
  SettingBilling,
  SettingBillingSeats,
  SettingBillingUsage,
  SettingNotification,
  SettingNotificationCheckbox,
  SettingNotificationSocial,
  SettingProfile,
  SettingProfileMinimal,
  SettingProfileWithTheme,
  SettingTeam01,
  SettingTeam02,
  SettingTeam03,
} from '../../index'

export const SettingsPage = () => {
  return (
    <div>
      <Container>
        <H1>Paramètres</H1>
      </Container>
      <Container maxW="container.xl" py="10">
        <VStack gap="10" align="stretch">
          <Stack gap="4">
            <Heading size="md">Setting Authentication</Heading>
            <SettingAuthentication />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Billing</Heading>
            <SettingBilling />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Billing Seats</Heading>
            <SettingBillingSeats />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Billing Usage</Heading>
            <SettingBillingUsage />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Notification</Heading>
            <SettingNotification />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Notification Checkbox</Heading>
            <SettingNotificationCheckbox />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Notification Social</Heading>
            <SettingNotificationSocial />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Profile</Heading>
            <SettingProfile />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Profile Minimal</Heading>
            <SettingProfileMinimal />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Profile with Theme</Heading>
            <SettingProfileWithTheme />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Team 01</Heading>
            <SettingTeam01 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Team 02</Heading>
            <SettingTeam02 />
          </Stack>
          <Stack gap="4">
            <Heading size="md">Setting Team 03</Heading>
            <SettingTeam03 />
          </Stack>
        </VStack>
      </Container>
    </div>
  )
}
