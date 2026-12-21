import {
  Box,
  Card,
  Center,
  Heading,
  HStack,
  Icon,
  Text,
} from '@chakra-ui/react'
import { ReactNode } from 'react'
import type { IconType } from 'react-icons'

interface SettingsCardProps {
  /** Icon shown in the rounded square beside the title. */
  icon: IconType
  title: string
  description?: ReactNode
  children: ReactNode
}

/**
 * Settings section wrapped in a card with an icon header (rounded square +
 * title + description), then the form content below.
 */
export const SettingsCard = ({
  icon,
  title,
  description,
  children,
}: SettingsCardProps) => {
  return (
    <Card.Root rounded="2xl" borderWidth="1px" shadow="sm" overflow="hidden">
      <Card.Body p={{ base: 5, md: 8 }}>
        <HStack align="flex-start" gap={4} mb={{ base: 6, md: 8 }}>
          <Center
            boxSize={11}
            rounded="xl"
            bg="bg.muted"
            color="fg"
            flexShrink={0}
          >
            <Icon as={icon} boxSize={5} />
          </Center>
          <Box flex="1" minW={0}>
            <Heading size="md">{title}</Heading>
            {description ? (
              <Text color="fg.muted" fontSize="sm" mt={1}>
                {description}
              </Text>
            ) : null}
          </Box>
        </HStack>
        {children}
      </Card.Body>
    </Card.Root>
  )
}
