import { Container, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { ProfilePoolingHeroFragment } from '@/graphql/api/generated'

export const ProfilePoolingHero = ({
  user,
}: {
  user: ProfilePoolingHeroFragment
}) => {
  const { t } = useTranslation()

  return (
    <Container pt={{ base: '16', md: '24' }}>
      <VStack gap="10" textAlign="center">
        <Stack gap="4">
          <Heading
            as="h1"
            textStyle={{ base: '4xl', md: '6xl' }}
            maxW={{ md: '4xl' }}
            mx="auto"
            lineHeight="tighter"
          >
            <EmphasisText color="brand.fg">
              {t('accountManagement.profile.pooling.title', {
                context: user.gender,
                firstname: user.firstname,
              })}
            </EmphasisText>
          </Heading>
          <Text
            color="fg.muted"
            textStyle={{ base: 'lg', md: 'xl' }}
            maxW={{ md: '4xl' }}
            mx="auto"
          >
            {t('accountManagement.profile.pooling.description', {
              context: user.gender,
              firstname: user.firstname,
            })}
          </Text>
        </Stack>
      </VStack>
    </Container>
  )
}
