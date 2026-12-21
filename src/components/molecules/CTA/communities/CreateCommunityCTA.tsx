import {
  Box,
  Button,
  Heading,
  HStack,
  Icon,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaEuroSign, FaHandshake, FaHeart, FaTools } from 'react-icons/fa'

import { useAuth } from '@/auth/useAuth'
import { useColorModeValue } from '@/components/ui/color-mode'
import { CommunitiesRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useLocation, useNavigate } from '@/routing'

export const CreateCommunityCTA = () => {
  const { t } = useTranslation()
  const location = useLocation()
  const auth = useAuth()
  const navigate = useNavigate()
  const bgColor = useColorModeValue('white', 'gray.900')
  const borderColor = useColorModeValue('brand.400', 'brand.400')
  const titleColor = useColorModeValue('gray.900', 'brand.400')
  const textColor = useColorModeValue('gray.600', 'gray.200')

  return (
    <Box
      w="full"
      p={6}
      bg={bgColor}
      color={textColor}
      rounded="lg"
      boxShadow="2xl"
      borderWidth="2px"
      borderColor={borderColor}
    >
      <VStack align="start" gap={6}>
        <Box
          w="full"
          h={{ base: '100px', md: '120px' }}
          bg={useColorModeValue('brand.50', 'gray.800')}
          rounded="lg"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <Icon
            as={FaTools}
            boxSize={{ base: '48px', md: '64px' }}
            color="brand.fg"
          />
        </Box>

        <VStack align="start" gap={4}>
          <Heading size={{ base: 'md', md: 'lg' }} color={titleColor}>
            {t('communities.createCTA.title')}
          </Heading>
          <Text color={textColor} fontSize={{ base: 'sm', md: 'md' }}>
            {t('communities.createCTA.description')}
          </Text>

          <VStack gap={3} align="stretch">
            <HStack gap={2}>
              <Icon as={FaHandshake} color="brand.fg" />
              <Text fontSize={{ base: 'sm', md: 'md' }}>
                {t('communities.createCTA.features.simple')}
              </Text>
            </HStack>
            <HStack gap={2}>
              <Icon as={FaHeart} color="brand.fg" />
              <Text fontSize={{ base: 'sm', md: 'md' }}>
                {t('communities.createCTA.features.help')}
              </Text>
            </HStack>
            <HStack gap={2}>
              <Icon as={FaEuroSign} color="brand.fg" />
              <Text fontSize={{ base: 'sm', md: 'md' }}>
                {t('communities.createCTA.features.free')}
              </Text>
            </HStack>
          </VStack>
          {auth.user ? (
            <Button size={{ base: 'md', md: 'lg' }} w="full" asChild>
              <Link to={CommunitiesRoutes.New}>
                {t('communities.createCTA.button')}
              </Link>
            </Button>
          ) : (
            <Button
              onClick={() =>
                navigate(UserRoutes.Login, {
                  state: { from: location },
                })
              }
            >
              {t('communities.createCTA.title')}
            </Button>
          )}
        </VStack>
      </VStack>
    </Box>
  )
}
