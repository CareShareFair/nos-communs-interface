'use client'

import { Badge, Box, chakra, HStack, Icon, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  LuBuilding2,
  LuChevronRight,
  LuHeartHandshake,
  LuLandmark,
  LuUser,
} from 'react-icons/lu'

import { LienAide } from '@/nosCommuns/aide/LienAide'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import type { OnboardingAudience } from './onboardingDraft'

interface GuidedAudienceStepProps {
  onSelect: (audience: OnboardingAudience) => void
  onHover?: (audience: OnboardingAudience | null) => void
}

const AUDIENCE_OPTIONS: Array<{
  id: OnboardingAudience
  icon: typeof LuLandmark
  colorPalette: string
  badgeKind: 'trial' | 'free'
}> = [
  // Nos Communs (étude parcours, lot D) : la personne qui vient prêter ou emprunter près de
  // chez elle (le cas le plus courant) voit son choix en premier ; avant, il venait en dernier,
  // après « Un groupe de personnes (… voisins) » qui crée un groupe.
  { id: 'individual', icon: LuUser, colorPalette: 'yellow', badgeKind: 'free' },
  { id: 'other', icon: LuBuilding2, colorPalette: 'brand', badgeKind: 'free' },
  {
    id: 'association',
    icon: LuHeartHandshake,
    colorPalette: 'green',
    badgeKind: 'trial',
  },
  {
    id: 'local_authority',
    icon: LuLandmark,
    colorPalette: 'brand',
    badgeKind: 'trial',
  },
]

/**
 * Step 1: Lightweight guiding question replacing the 3-card pricing wall.
 * One click selects the profile and immediately moves to the right next question.
 */
export const GuidedAudienceStep = ({
  onSelect,
  onHover,
}: GuidedAudienceStepProps) => {
  const { t } = useTranslation()

  return (
    <Stack gap="6" w="full">
      <Stack gap="3">
        {AUDIENCE_OPTIONS.map((option) => (
          <chakra.button
            key={option.id}
            type="button"
            textAlign="left"
            w="full"
            p={{ base: 4, md: 5 }}
            rounded="2xl"
            borderWidth="1px"
            borderColor="border"
            bg="bg.panel"
            cursor="pointer"
            transition="all 0.16s ease"
            _hover={{
              borderColor: `${option.colorPalette}.500`,
              bg: 'bg.subtle',
              transform: 'translateX(2px)',
            }}
            _focusVisible={{
              outline: '2px solid',
              outlineColor: `${option.colorPalette}.500`,
              outlineOffset: '2px',
            }}
            onClick={() => onSelect(option.id)}
            onMouseEnter={() => onHover?.(option.id)}
            onMouseLeave={() => onHover?.(null)}
          >
            <HStack gap="4" align="center" justify="space-between">
              <HStack gap="4" align="center" minW="0">
                <Box
                  w="11"
                  h="11"
                  rounded="xl"
                  bg={`${option.colorPalette}.subtle`}
                  color={`${option.colorPalette}.fg`}
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <Icon as={option.icon} boxSize="5" />
                </Box>
                <Stack gap="0.5" minW="0">
                  <HStack gap="2" wrap="wrap">
                    <Text fontWeight="semibold" textStyle="md">
                      {t(
                        `register.guidedFlow.audience.options.${option.id}.title`
                      )}
                    </Text>
                    <Badge
                      size="sm"
                      colorPalette={
                        option.badgeKind === 'free' ? 'green' : undefined
                      }
                      variant={option.badgeKind === 'free' ? 'subtle' : 'solid'}
                      bg={option.badgeKind === 'trial' ? '#FFDE59' : undefined}
                      color={
                        option.badgeKind === 'trial' ? '#131720' : undefined
                      }
                      fontWeight="semibold"
                      rounded="full"
                    >
                      {t(
                        option.badgeKind === 'free'
                          ? 'register.guidedFlow.audience.freeBadge'
                          : 'register.guidedFlow.audience.trialBadge'
                      )}
                    </Badge>
                  </HStack>
                  <Text textStyle="sm" color="fg.muted">
                    {t(
                      `register.guidedFlow.audience.options.${option.id}.subtitle`
                    )}
                  </Text>
                </Stack>
              </HStack>
              <Icon
                as={LuChevronRight}
                boxSize="5"
                color="fg.muted"
                flexShrink={0}
              />
            </HStack>
          </chakra.button>
        ))}
      </Stack>

      <Text textStyle="sm" color="fg.muted" pt="2">
        {t('register.guided.alreadyHaveAccount')}{' '}
        <Link
          to={UserRoutes.Login}
          style={{ fontWeight: 600, textDecoration: 'underline' }}
        >
          {t('login.title')}
        </Link>
      </Text>
      {/* Nos Communs (étude parcours, lot D) */}
      <LienAide />
    </Stack>
  )
}
