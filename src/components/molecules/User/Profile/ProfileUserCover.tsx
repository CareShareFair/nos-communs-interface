import {
  Badge,
  Flex,
  Float,
  Heading,
  HStack,
  Span,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { getAge } from '@utils/getAge'
import { useTranslation } from 'react-i18next'
import { LuUserPlus } from 'react-icons/lu'

import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { ContactUserModal } from '@/components/molecules/Modal/Pooling/Material/ContactUserModal'
import { VerifiedBadge } from '@/components/molecules/User/Profile/VerifiedBadge'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ProfileUserCoverFragment } from '@/graphql/api/generated'

export const ProfileUserCover = ({
  user,
  w = '5xl',
}: {
  user: Omit<ProfileUserCoverFragment, 'lastname'>
  w?: string
}) => {
  const isSocialEnabled = false
  const { t } = useTranslation()
  const age = user.birthDate ? getAge(user.birthDate) : null

  return (
    <VStack gap="6" pt={{ base: '4', md: '50px' }} w="full">
      {/* Nos Communs : pleine largeur sur téléphone (la largeur fixe « 5xl »
          poussait tout le bloc hors de l'écran à gauche). */}
      <Flex
        gap={{ base: '4', md: '8' }}
        direction={{ base: 'column-reverse', md: 'row' }}
        w={{ base: 'full', md: w }}
        maxW="full"
        alignItems={{ base: 'center', md: 'flex-start' }}
      >
        <Stack flex="1" gap="4" minW="0" w="full">
          <Stack gap="1">
            <HStack gap={2} alignItems="center" flexWrap="wrap">
              <Heading size="2xl">{user.fullname}</Heading>
              {(user.circleMemberships?.totalCount ?? 0) > 0 && (
                <VerifiedBadge user={user} />
              )}
              <InsuranceCertificateBadge
                insuranceCertificate={user.insuranceCertificateDocument}
                user={user}
                context="user"
              />
            </HStack>
            <HStack color="fg.muted" flexWrap="wrap">
              {!['', undefined].includes(user.gender) && (
                <Span>
                  {t('user.profile.genderPronom', {
                    context: user.gender,
                  })}{' '}
                  •
                </Span>
              )}{' '}
              {age && <Span>{t('user.profile.age', { age })} • </Span>}{' '}
              {user.city && (
                <Span>
                  {user.city} {user.country}
                </Span>
              )}
            </HStack>
          </Stack>

          {user.bio && <Text whiteSpace={'pre-wrap'}>{user.bio}</Text>}

          {isSocialEnabled && (
            <>
              <HStack mt="2" gap="4">
                <HStack gap="1">
                  <Span fontWeight="semibold">0</Span>
                  <Span color="fg.muted">followers</Span>
                </HStack>
                <HStack gap="1">
                  <Span fontWeight="semibold">0</Span>
                  <Span color="fg.muted">following</Span>
                </HStack>
              </HStack>
            </>
          )}
          {/* Nos Communs : « Suivre » n'existe pas encore, on ne montre que
              « Envoyer un message ». */}
          <Flex mt="2" gap={3} flexWrap="wrap">
            {isSocialEnabled && (
              <Button>
                <LuUserPlus /> {t('social.follow.button.label')}
                <Float placement="top-end">
                  <Badge size="sm" variant="solid" colorPalette="green">
                    {t('global:soon')}
                  </Badge>
                </Float>
              </Button>
            )}
            <ContactUserModal user={user} />
          </Flex>
        </Stack>

        <Avatar
          name={user.fullname}
          borderWidth="1px"
          borderColor="blackAlpha.50"
          src={user.avatar?.contentUrl}
          css={{
            '--avatar-size': 'sizes.32',
            '--avatar-font-size': 'fontSizes.3xl',
          }}
        />
      </Flex>
    </VStack>
  )
}
