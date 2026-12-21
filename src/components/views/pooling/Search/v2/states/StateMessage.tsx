import { Flex, Heading, Stack, type StackProps, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'

type Props = StackProps & {
  icon: ReactNode
  tone: 'brand' | 'danger'
  title: ReactNode
  description?: ReactNode
}

/** Centred message of a results state (empty, stale, error): icon tile, title, text, actions. */
export const StateMessage = ({
  icon,
  tone,
  title,
  description,
  children,
  ...props
}: Props) => (
  <Stack
    align="center"
    gap={{ base: 3, md: 4 }}
    mx="auto"
    maxW="34rem"
    py={{ base: 6, md: 10 }}
    textAlign="center"
    {...props}
  >
    <Flex
      aria-hidden
      boxSize={{ base: '64px', md: '72px' }}
      rounded="3xl"
      align="center"
      justify="center"
      fontSize="2xl"
      fontWeight="extrabold"
      bg={tone === 'brand' ? 'brand.subtle' : 'red.subtle'}
      color={tone === 'brand' ? 'fg' : 'red.fg'}
    >
      {icon}
    </Flex>
    <Heading as="h2" fontFamily="heading" textStyle={{ base: 'xl', md: '2xl' }}>
      {title}
    </Heading>
    {description && (
      <Text color="fg.muted" textStyle={{ base: 'sm', md: 'md' }}>
        {description}
      </Text>
    )}
    {children}
  </Stack>
)

/** Bordered pill of the states' actions; `primary` wears the brand colour. */
export const stateActionProps = (primary = false) =>
  ({
    rounded: 'full',
    borderWidth: '2px',
    borderColor: 'fg',
    fontWeight: 'bold',
    minH: '11',
    bg: primary ? 'brand.solid' : 'bg.panel',
    color: primary ? 'brand.contrast' : 'fg',
  }) as const
