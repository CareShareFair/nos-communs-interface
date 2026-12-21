import { Box, Button, HStack, Kbd, Text, VStack } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { LuFilter, LuSearch, LuSettings, LuZap } from 'react-icons/lu'

import { KeyboardShortcutBadge } from './KeyboardShortcutBadge'

const meta: Meta<typeof KeyboardShortcutBadge> = {
  title: 'Atoms/Badge/KeyboardShortcutBadge',
  component: KeyboardShortcutBadge,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Un badge qui affiche une icône avec un tooltip contenant le raccourci clavier au survol.',
      },
    },
  },
  argTypes: {
    size: {
      control: { type: 'select' },
      options: ['sm', 'md', 'lg'],
    },
    variant: {
      control: { type: 'select' },
      options: ['solid', 'subtle', 'outline'],
    },
    colorScheme: {
      control: { type: 'select' },
      options: ['gray', 'blue', 'green', 'red', 'purple', 'orange'],
    },
  },
}

export default meta
type Story = StoryObj<typeof KeyboardShortcutBadge>

export const Default: Story = {
  args: {
    icon: <LuZap size={12} />,
    tooltipContent: <Kbd fontSize="xs">Ctrl+Shift+F</Kbd>,
    size: 'sm',
    variant: 'subtle',
    colorScheme: 'gray',
  },
  render: (args) => (
    <Box p="8" bg="gray.50" borderRadius="md">
      <HStack gap="2">
        <Button variant="outline">
          <LuFilter />
          Filtres
        </Button>
        <KeyboardShortcutBadge {...args} />
      </HStack>
    </Box>
  ),
}

export const WithSearchButton: Story = {
  args: {
    icon: <LuZap size={12} />,
    tooltipContent: <Kbd fontSize="xs">Ctrl+K</Kbd>,
    size: 'sm',
    variant: 'subtle',
    colorScheme: 'blue',
  },
  render: (args) => (
    <Box p="8" bg="gray.50" borderRadius="md">
      <HStack gap="2">
        <Button variant="outline">
          <LuSearch />
          Rechercher
        </Button>
        <KeyboardShortcutBadge {...args} />
      </HStack>
    </Box>
  ),
}

export const WithSettingsButton: Story = {
  args: {
    icon: <LuZap size={12} />,
    tooltipContent: <Kbd fontSize="xs">Ctrl+,</Kbd>,
    size: 'md',
    variant: 'solid',
    colorScheme: 'purple',
  },
  render: (args) => (
    <Box p="8" bg="gray.50" borderRadius="md">
      <HStack gap="2">
        <Button variant="outline">
          <LuSettings />
          Paramètres
        </Button>
        <KeyboardShortcutBadge {...args} />
      </HStack>
    </Box>
  ),
}

export const DifferentPositions: Story = {
  render: () => (
    <VStack gap="8" p="8" bg="gray.50" borderRadius="md">
      <Text fontWeight="bold">Différentes positions de tooltip :</Text>
      <HStack gap="8">
        <HStack gap="2">
          <Button variant="outline">Top</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            tooltipProps={{ placement: 'top' }}
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Bottom</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+G</Kbd>}
            tooltipProps={{ placement: 'bottom' }}
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Left</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+H</Kbd>}
            tooltipProps={{ placement: 'left' }}
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Right</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+J</Kbd>}
            tooltipProps={{ placement: 'right' }}
          />
        </HStack>
      </HStack>
    </VStack>
  ),
}

export const DifferentSizes: Story = {
  render: () => (
    <VStack gap="8" p="8" bg="gray.50" borderRadius="md">
      <Text fontWeight="bold">Différentes tailles :</Text>
      <HStack gap="8">
        <HStack gap="2">
          <Button variant="outline" size="sm">
            Small
          </Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={10} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            size="sm"
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline" size="md">
            Medium
          </Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            size="md"
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline" size="lg">
            Large
          </Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={14} />}
            tooltipContent={<Kbd fontSize="sm">Ctrl+F</Kbd>}
            size="lg"
          />
        </HStack>
      </HStack>
    </VStack>
  ),
}

export const DifferentVariants: Story = {
  render: () => (
    <VStack gap="8" p="8" bg="gray.50" borderRadius="md">
      <Text fontWeight="bold">Différentes variantes :</Text>
      <HStack gap="8">
        <HStack gap="2">
          <Button variant="outline">Subtle</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            variant="subtle"
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Solid</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            variant="solid"
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Outline</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            variant="outline"
          />
        </HStack>
      </HStack>
    </VStack>
  ),
}

export const WithCustomTooltipSettings: Story = {
  render: () => (
    <VStack gap="8" p="8" bg="gray.50" borderRadius="md">
      <Text fontWeight="bold">Options de tooltip personnalisées :</Text>
      <HStack gap="8">
        <HStack gap="2">
          <Button variant="outline">Rapide</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+F</Kbd>}
            tooltipProps={{
              openDelay: 100,
              closeDelay: 50,
              showArrow: false,
            }}
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Lent</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+G</Kbd>}
            tooltipProps={{
              openDelay: 800,
              closeDelay: 300,
              showArrow: true,
            }}
          />
        </HStack>
        <HStack gap="2">
          <Button variant="outline">Avec flèche</Button>
          <KeyboardShortcutBadge
            icon={<LuZap size={12} />}
            tooltipContent={<Kbd fontSize="xs">Ctrl+H</Kbd>}
            tooltipProps={{
              showArrow: true,
              placement: 'bottom',
            }}
          />
        </HStack>
      </HStack>
    </VStack>
  ),
}
