import { Container, Flex, Heading, Stack, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaCompass } from 'react-icons/fa'

import { EmphasisText } from '@/components/atoms/Text/EmphasisText'

import { DiscoverCommunities } from './DiscoverCommunities'

export const CirclesDiscoverView = () => {
  const { t } = useTranslation()

  return (
    <Container>
      <Container maxW="container.xl" py={{ base: 4, md: 10 }}>
        <VStack gap={8} align="center">
          <Stack align="center" gap="8">
            <VStack gap="3" textAlign="center">
              {/* Nos Communs : titre plus petit sur téléphone (il occupait tout le premier écran). */}
              <Heading
                as="h2"
                size={{ base: '2xl', md: '4xl', lg: '5xl' }}
                fontWeight="medium"
              >
                <Flex direction="column" align="center" gap={2}>
                  <FaCompass />
                  <EmphasisText color="brand.fg">
                    {t('pooling.search.noCommunity.title')}
                  </EmphasisText>
                </Flex>
              </Heading>
              <EmphasisText color="brand.fg">
                {t('pooling.search.noCommunity.description')}
              </EmphasisText>
            </VStack>
          </Stack>
        </VStack>
      </Container>
      <DiscoverCommunities />
    </Container>
  )
}
