import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react'
import { useStateMachine } from 'little-state-machine'
import { useTranslation } from 'react-i18next'
import { FaEnvelopeOpenText } from 'react-icons/fa'
import { LuArrowRight } from 'react-icons/lu'

import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import { ImagePlaceholder } from '@/components/templates/image-placeholder'
import { useStepWizard } from '@/components/wizard/StepWizardContext'

export const useWelcomeStep = () => {
  const { t } = useTranslation()
  const { next } = useStepWizard()
  const { state } = useStateMachine()
  const invitedNetworkName = state.invitedNetworkName
  const invitedNetworkLogoUrl = state.invitedNetworkLogoUrl
  const invitedCircleName = state.invitedCircleName
  const invitedCircleLogoUrl = state.invitedCircleLogoUrl
  const hasInvitationTarget = Boolean(invitedNetworkName || invitedCircleName)
  const invitationLogoUrl = invitedNetworkName
    ? invitedNetworkLogoUrl
    : invitedCircleLogoUrl
  const invitationLogoName = invitedNetworkName ?? invitedCircleName
  const invitationTitle = invitedNetworkName
    ? t('register.wizard.welcome.invitationInfo.networkTitle')
    : t('register.wizard.welcome.invitationInfo.communityTitle')
  const invitationMessage = invitedNetworkName
    ? t('register.wizard.welcome.invitationInfo.network', {
        name: invitedNetworkName,
      })
    : t('register.wizard.welcome.invitationInfo.community', {
        name: invitedCircleName,
      })

  return {
    title: t('register.wizard.welcome.title'),
    description: invitedNetworkName
      ? t('register.wizard.welcome.descriptionNetworkInvitation', {
          name: invitedNetworkName,
        })
      : t('register.wizard.welcome.description'),
    right: <ImagePlaceholder image={'/photos/community-blured.webp'} />,
    left: (
      <Box mt="8" minH={{ base: 'auto', md: '200px' }}>
        {hasInvitationTarget && (
          <Box
            mb="6"
            p={{ base: '3', md: '4' }}
            borderWidth="1px"
            borderColor="brand.300"
            bg="brand.500"
            borderRadius="lg"
            _dark={{
              bg: 'brand.solid',
              borderColor: 'brand.700',
              color: 'black',
            }}
          >
            <HStack align="center" gap="4">
              <Box
                flexShrink={0}
                display="flex"
                alignItems="center"
                justifyContent="center"
                minW={{ base: '56px', md: '64px' }}
                minH={{ base: '56px', md: '64px' }}
              >
                {invitationLogoUrl && invitationLogoName ? (
                  <NetworkLogo
                    network={
                      {
                        name: invitationLogoName,
                        logo: {
                          contentUrl: invitationLogoUrl,
                        },
                      } as any
                    }
                    size="2xl"
                  />
                ) : (
                  <FaEnvelopeOpenText />
                )}
              </Box>
              <VStack align="start" gap="1" flex="1">
                <Text fontWeight="semibold">{invitationTitle}</Text>
                <Text fontSize="sm">{invitationMessage}</Text>
              </VStack>
            </HStack>
          </Box>
        )}
        <Button
          size="xl"
          minW="8rem"
          onClick={() => {
            next()
          }}
          variant="subtle"
        >
          {t('register.wizard.welcome.start')} <LuArrowRight />
        </Button>
      </Box>
    ),
  }
}
