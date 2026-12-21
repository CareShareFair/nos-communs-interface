import {
  Box,
  Center,
  Container,
  Flex,
  Heading,
  HStack,
  Stack,
  Text,
} from '@chakra-ui/react'
import { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { useStepWizard } from '@/components/wizard/StepWizardContext'

import { useColorModeValue } from '../ui/color-mode'

/** Chakra palette token as CSS variable (e.g. green.50 → var(--chakra-colors-green-50)). */
const chakraColor = (token: string) =>
  `var(--chakra-colors-${token.replaceAll('.', '-')})`

const SHELL_GRADIENT_LIGHT = `radial-gradient(circle at 20% 20%, rgba(255, 51, 153, 0.12) 0%, transparent 48%), radial-gradient(circle at 82% 78%, rgba(255, 222, 89, 0.22) 0%, transparent 52%), linear-gradient(180deg, #FEFAEB 0%, #F7F5F0 100%)`

const SHELL_GRADIENT_DARK = `radial-gradient(circle at 22% 18%, rgba(255, 51, 153, 0.18) 0%, transparent 46%), radial-gradient(circle at 80% 82%, rgba(26, 102, 255, 0.14) 0%, transparent 50%), linear-gradient(180deg, ${chakraColor('gray.900')} 0%, ${chakraColor('gray.950')} 100%)`

// Soft blue ambient glow for community wizard.
const SHELL_GRADIENT_BLUE_LIGHT = `radial-gradient(circle at 22% 20%, rgba(26, 102, 255, 0.14) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(6, 182, 212, 0.14) 0%, transparent 50%), linear-gradient(180deg, ${chakraColor('blue.50')} 0%, ${chakraColor('gray.50')} 100%)`

const SHELL_GRADIENT_BLUE_DARK = `radial-gradient(circle at 22% 18%, rgba(26, 102, 255, 0.22) 0%, transparent 48%), radial-gradient(circle at 82% 82%, rgba(6, 182, 212, 0.14) 0%, transparent 50%), linear-gradient(180deg, ${chakraColor('gray.900')} 0%, ${chakraColor('gray.950')} 100%)`

interface ProgressIndicatorProps {
  totalSteps: number
  currentStep: number
}

const ProgressIndicator = (props: ProgressIndicatorProps) => {
  const { totalSteps, currentStep } = props
  const stepsArray = Array.from({ length: totalSteps }, (_, i) => i + 1)
  return (
    <HStack>
      {stepsArray.map((step) => (
        <Box
          key={step}
          bg={
            currentStep === step ? 'colorPalette.solid' : 'colorPalette.muted'
          }
          w={currentStep === step ? '10' : '6'}
          transition="all"
          h="1.5"
        />
      ))}
    </HStack>
  )
}

interface StepperImageDiptychLayoutProps {
  title: string
  description: string
  leftElement: ReactNode
  rightElement: ReactNode
  /** Center the right pane content (e.g. preview card); default fills the column. */
  rightContentAlignment?: 'stretch' | 'center'
  /**
   * Gradient on the outer shell and right pane (e.g. network wizard).
   * Left column: white (light) / gray.800 (dark).
   */
  shellGradient?: boolean
  /**
   * Gradient palette when `shellGradient` is on:
   * `green` (default, gray–green, network) or `blue` (colorful, community).
   */
  shellGradientVariant?: 'green' | 'blue'
}

export const StepperDiptychLayout = (props: StepperImageDiptychLayoutProps) => {
  const { totalSteps, currentStep } = useStepWizard()
  const { t } = useTranslation()
  const {
    title,
    description,
    leftElement,
    rightElement,
    rightContentAlignment = 'stretch',
    shellGradient = false,
    shellGradientVariant = 'green',
  } = props

  const leftPaneSolidBg = useColorModeValue('white', 'gray.800')
  const leftIntroTextColor = useColorModeValue('gray.600', 'white')
  const shellGreenGrayGradient = useColorModeValue(
    SHELL_GRADIENT_LIGHT,
    SHELL_GRADIENT_DARK
  )
  const shellBlueGradient = useColorModeValue(
    SHELL_GRADIENT_BLUE_LIGHT,
    SHELL_GRADIENT_BLUE_DARK
  )
  const shellGradientCss =
    shellGradientVariant === 'blue' ? shellBlueGradient : shellGreenGrayGradient

  return (
    <Box minH="full" bg={leftPaneSolidBg}>
      <Flex
        minH={{ base: 'auto', lg: 'calc(100dvh - 5rem)' }}
        w="full"
        align="stretch"
      >
        <Box
          flex="1"
          // Nos Communs : la colonne ne s'élargit jamais au-delà de l'écran.
          minW="0"
          bg={leftPaneSolidBg}
          display="flex"
          justifyContent="center"
        >
          <Container
            maxW="2xl"
            display="flex"
            flex="1"
            flexDirection="column"
            px={{ base: 4, md: 8 }}
          >
            <Stack
              gap={{ base: 5, md: 8 }}
              flex="1"
              pt={{ base: 4, md: 8 }}
              pb="6"
            >
              <Stack>
                {currentStep > 0 && currentStep <= totalSteps && (
                  <Text fontWeight="medium" textStyle="xs" color="fg.muted">
                    {t('stepper.step', {
                      currentStep,
                      totalSteps,
                    })}
                  </Text>
                )}
                {/* Nos Communs : titre moins haut sur téléphone, le formulaire reste visible. */}
                <Heading size={{ base: '3xl', md: '4xl', lg: '5xl' }}>
                  {title}
                </Heading>
                <EmphasisText color={leftIntroTextColor}>
                  {description}
                </EmphasisText>
              </Stack>
              {leftElement}
            </Stack>
            {currentStep > 0 && currentStep <= totalSteps && (
              <Center py="6">
                <ProgressIndicator
                  totalSteps={totalSteps}
                  currentStep={currentStep}
                />
              </Center>
            )}
          </Container>
        </Box>
        {rightContentAlignment === 'center' ? (
          <Box
            flex="1"
            maxW="4xl"
            hideBelow="lg"
            alignSelf="stretch"
            bg={shellGradient ? shellGradientCss : undefined}
            borderStartWidth="1px"
            borderColor="border"
          >
            <Flex
              position="sticky"
              top="5rem"
              h="calc(100dvh - 5rem)"
              align="center"
              justify="center"
              p="8"
              overflow="auto"
            >
              {rightElement}
            </Flex>
          </Box>
        ) : (
          <Box
            flex="1"
            maxW="4xl"
            hideBelow="lg"
            alignSelf="stretch"
            minH={0}
            bg={shellGradient ? shellGradientCss : undefined}
            borderStartWidth={shellGradient ? '1px' : undefined}
            borderColor="border"
          >
            {rightElement}
          </Box>
        )}
      </Flex>
    </Box>
  )
}
