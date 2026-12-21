import { Input, Stack } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import { LuShieldCheck } from 'react-icons/lu'

import { FormSection } from './form-section'

const meta: Meta<typeof FormSection> = {
  title: 'ui/FormSection',
  component: FormSection,
  args: {
    title: 'Informations générales',
    description:
      'Le nom et la description de votre réseau, visibles par vos membres.',
    children: (
      <Stack gap="4" w="full" maxW="md">
        <Input placeholder="Nom du réseau" />
        <Input placeholder="Description" />
      </Stack>
    ),
  },
}

export default meta
type Story = StoryObj<typeof FormSection>

export const Default: Story = {}

export const WithLegendIcon: Story = {
  args: {
    title: 'Authentification unique (SSO)',
    description:
      "Laissez vos membres se connecter avec le fournisseur d'identité de votre organisation.",
    legendIcon: LuShieldCheck,
    children: (
      <Stack gap="4" w="full" maxW="md">
        <Input placeholder="URL de découverte OIDC" />
        <Input placeholder="Client ID" />
      </Stack>
    ),
  },
}
