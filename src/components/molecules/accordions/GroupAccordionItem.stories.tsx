import { Accordion, Box, Stack, Text } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import {
  LuCalendarCheck,
  LuFileText,
  LuLock,
  LuPackage,
  LuTimer,
  LuTruck,
  LuUndoDot,
} from 'react-icons/lu'

import { GroupAccordionItem } from './GroupAccordionItem'

const meta: Meta<typeof GroupAccordionItem> = {
  title: 'Molecules/Accordions/GroupAccordionItem',
  component: GroupAccordionItem,
  decorators: [
    (Story) => (
      <Box
        p={4}
        maxW="container.sm"
        bg="gray.100"
        _dark={{ bg: 'gray.900' }}
        borderRadius="md"
      >
        <Accordion.Root multiple defaultValue={['item']} variant="plain">
          <Story />
        </Accordion.Root>
      </Box>
    ),
  ],
  tags: ['autodocs'],
  argTypes: {
    colorScheme: {
      control: 'select',
      options: ['yellow', 'blue', 'pink', 'green', 'teal', 'orange', 'purple'],
    },
    status: {
      control: 'radio',
      options: ['none', 'customized', 'inherited'],
    },
  },
}

export default meta
type Story = StoryObj<typeof GroupAccordionItem>

export const Default: Story = {
  args: {
    value: 'item',
    icon: <LuPackage size={18} />,
    colorScheme: 'yellow',
    title: 'Tarifs & caution',
    children: <Text>Contenu pour les tarifs et cautions.</Text>,
  },
}

export const WithSummary: Story = {
  args: {
    value: 'item',
    icon: <LuTimer size={18} />,
    colorScheme: 'blue',
    title: "Limites d'emprunt",
    summary: '2 jours min · 14 jours max · 3 unités max',
    children: <Text>Contenu pour les limites de durée et de quantité.</Text>,
  },
}

export const StatusCustomized: Story = {
  name: 'Status — Personnalisé',
  args: {
    value: 'item',
    icon: <LuLock size={18} />,
    colorScheme: 'pink',
    title: 'Accès & habilitations',
    status: 'customized',
    children: <Text>Conditions personnalisées pour ce cercle.</Text>,
  },
}

export const StatusInherited: Story = {
  name: 'Status — Hérité',
  args: {
    value: 'item',
    icon: <LuFileText size={18} />,
    colorScheme: 'green',
    title: 'Document & formalisation',
    status: 'inherited',
    children: <Text>Conditions héritées du matériel parent.</Text>,
  },
}

export const ChecklistGroup: Story = {
  name: 'Checklist group (workflows)',
  args: {
    value: 'item',
    icon: <LuCalendarCheck size={18} />,
    colorScheme: 'blue',
    title: 'Checklist de réservation',
    summary: '3 points de contrôle',
    children: (
      <Stack gap={2}>
        <Text fontSize="sm">☑ Vérifier la disponibilité</Text>
        <Text fontSize="sm">☑ Confirmer les dates</Text>
        <Text fontSize="sm">☑ Accepter les conditions</Text>
      </Stack>
    ),
  },
}

export const MultipleItems: Story = {
  name: 'Multiple items (composition)',
  decorators: [
    (Story) => (
      <Box
        p={4}
        maxW="container.sm"
        bg="gray.100"
        _dark={{ bg: 'gray.900' }}
        borderRadius="md"
      >
        <Accordion.Root
          multiple
          defaultValue={['booking', 'return']}
          variant="plain"
        >
          <GroupAccordionItem
            value="booking"
            icon={<LuCalendarCheck size={18} />}
            colorScheme="blue"
            title="Checklist de réservation"
            summary="2 points de contrôle"
          >
            <Text fontSize="sm">Contenu checklist réservation</Text>
          </GroupAccordionItem>
          <GroupAccordionItem
            value="pickup"
            icon={<LuTruck size={18} />}
            colorScheme="teal"
            title="Checklist de prise en charge"
          >
            <Text fontSize="sm">Contenu checklist prise en charge</Text>
          </GroupAccordionItem>
          <GroupAccordionItem
            value="return"
            icon={<LuUndoDot size={18} />}
            colorScheme="orange"
            title="Checklist de restitution"
            summary="1 point de contrôle"
            mb={0}
          >
            <Text fontSize="sm">Contenu checklist restitution</Text>
          </GroupAccordionItem>
        </Accordion.Root>
      </Box>
    ),
  ],
  render: () => <></>,
}
