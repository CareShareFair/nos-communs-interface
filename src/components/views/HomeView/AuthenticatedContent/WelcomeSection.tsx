import { Box, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { H1 } from '@/components/atoms/Heading'
import { useColorModeValue } from '@/components/ui/color-mode'
import { useContext } from '@/hooks/useContext'

export const WelcomeSection = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { isCircle, contextName } = useContext()
  const titleColor = useColorModeValue('brand.500', 'brand.300')
  const subtitleColor = useColorModeValue('gray.600', 'gray.400')
  const contextInfoColor = useColorModeValue('gray.500', 'gray.500')

  if (!user) {
    return null
  }

  return (
    // Nos Communs : plus compact sur téléphone (le bandeau prenait un tiers de l'écran)
    <Box textAlign="center" py={{ base: 4, md: 12 }} px={4}>
      <VStack gap={{ base: 1, md: 3 }}>
        <H1 fontSize={{ base: '2xl', md: '5xl' }} fontWeight="bold">
          <Text color={titleColor}>
            {t('home.authenticated.welcome.greeting', {
              firstname: user.firstname,
            })}
          </Text>
        </H1>
        {isCircle && contextName && (
          <Text
            fontSize={{ base: 'sm', md: 'md' }}
            color={contextInfoColor}
            maxW="600px"
          >
            {t('home.authenticated.welcome.contextInfo', {
              contextName,
            })}
          </Text>
        )}
        <Text
          fontSize={{ base: 'md', md: 'xl' }}
          color={subtitleColor}
          maxW="600px"
        >
          {t('home.authenticated.welcome.subtitle', {
            context: isCircle ? 'circle' : undefined,
          })}
        </Text>
      </VStack>
    </Box>
  )
}
