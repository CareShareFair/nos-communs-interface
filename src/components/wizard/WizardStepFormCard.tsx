import { Stack, type StackProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'

import { useColorModeValue } from '@/components/ui/color-mode'

type WizardStepFormCardProps = {
  children: ReactNode
  /** Wider steps (e.g. composition) can pass `3xl` or `full`. */
  maxW?: StackProps['maxW']
  maxH?: StackProps['maxH']
  overflowY?: StackProps['overflowY']
}

export const WizardStepFormCard = ({
  children,
  maxW = 'xl',
  maxH,
  overflowY,
}: WizardStepFormCardProps) => {
  return (
    <Stack
      gap={{ base: '6', md: '8' }}
      bg={useColorModeValue('white', 'gray.800')}
      p="8"
      rounded="2xl"
      shadow="lg"
      w="full"
      maxW={maxW}
      maxH={maxH}
      overflowY={overflowY}
      alignSelf="stretch"
    >
      {children}
    </Stack>
  )
}
