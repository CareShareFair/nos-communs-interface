import { Box, Heading, Link, Stack, Text } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { DsfrConnectButton } from '@/components/molecules/Form/AccountManagement/Login/sso/DsfrConnectButton'
import { FranceConnectButton } from '@/components/molecules/Form/AccountManagement/Login/sso/FranceConnectButton'
import { ProConnectButton } from '@/components/molecules/Form/AccountManagement/Login/sso/ProConnectButton'
import { ColorModeButton } from '@/components/ui/color-mode'

/**
 * Reference surface for the two State sign-in buttons.
 *
 * Their charter is strict and cannot be eyeballed from the app, where they sit behind both a
 * specific email domain AND the `sso-proconnect-franceconnect` feature flag — hence these
 * stories: a place to compare the rendering against
 * https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/boutons-franceconnect-et-proconnect
 * whenever the theme, the button recipe or the logo assets change.
 */
const meta = {
  // Storybook is an internal tool, never shipped to end users, so these render unconditionally —
  // the feature flag gates the app surfaces (login screen, network SSO settings), not this
  // reference page.
  title: 'Molecules/DSFR connect buttons',
  component: DsfrConnectButton,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof DsfrConnectButton>

export default meta

type Story = StoryObj<typeof DsfrConnectButton>

const Section = ({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) => (
  <Stack gap={3} align="flex-start">
    <Stack gap={0.5}>
      <Heading size="sm">{title}</Heading>
      {hint ? (
        <Text color="fg.muted" textStyle="sm">
          {hint}
        </Text>
      ) : null}
    </Stack>
    {children}
  </Stack>
)

/** ProConnect: what a collectivité's agent sees once their domain is recognized. */
export const ProConnect: Story = {
  render: () => (
    <Box p={8} maxW="md">
      <Section
        title="ProConnect"
        hint="Agent of a network on the Signature plan, after email-domain detection."
      >
        <ProConnectButton onClick={() => {}} />
      </Section>
    </Box>
  ),
}

/**
 * FranceConnect in its real current state: no broker is configured, so it renders disabled with
 * a "coming soon" note instead of the information link.
 */
export const FranceConnectComingSoon: Story = {
  render: () => (
    <Box p={8} maxW="md">
      <Section
        title="FranceConnect — not wired"
        hint="No alias configured: disabled, and the mandatory information link is replaced by the coming-soon note."
      >
        <FranceConnectButton />
      </Section>
    </Box>
  ),
}

/** What FranceConnect would look like once an alias is configured. */
export const FranceConnectEnabled: Story = {
  render: () => (
    <Box p={8} maxW="md">
      <Section
        title="FranceConnect — wired"
        hint="Reminder: FranceConnect is a citizen scheme, so enabling it for agents needs a separate DINUM authorization."
      >
        <FranceConnectButton onClick={() => {}} />
      </Section>
    </Box>
  ),
}

/**
 * Side by side, which is how the charter compliance is easiest to check: the two buttons must
 * share their geometry and only differ by logo width and left padding.
 */
export const SideBySide: Story = {
  render: () => (
    <Box p={8}>
      <Stack gap={8} align="flex-start">
        <Stack gap={1}>
          <Heading size="md">Charter check</Heading>
          <Text color="fg.muted" textStyle="sm">
            Compare against the{' '}
            <Link
              href="https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/boutons-franceconnect-et-proconnect"
              target="_blank"
              rel="noopener noreferrer"
              textDecoration="underline"
            >
              DSFR reference
            </Link>
            . Logos, wording and proportions must not be altered. These buttons
            keep their blue-france colours in dark mode on purpose — the DSFR
            has no dark variant.
          </Text>
          <Box pt={2}>
            <ColorModeButton />
          </Box>
        </Stack>
        <Stack gap={6} align="flex-start">
          <ProConnectButton onClick={() => {}} />
          <FranceConnectButton onClick={() => {}} />
        </Stack>
      </Stack>
    </Box>
  ),
}

/** Loading state, e.g. while the redirect to Keycloak is being prepared. */
export const Loading: Story = {
  render: () => (
    <Box p={8} maxW="md">
      <Stack gap={6} align="flex-start">
        <ProConnectButton onClick={() => {}} loading />
        <FranceConnectButton onClick={() => {}} loading />
      </Stack>
    </Box>
  ),
}
