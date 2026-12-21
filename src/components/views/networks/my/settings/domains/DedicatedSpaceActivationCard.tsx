import { useMutation } from '@apollo/client/react'
import {
  Badge,
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  HStack,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuGlobe,
  LuLock,
  LuMoveRight,
  LuPalette,
  LuSearch,
  LuShieldCheck,
  LuSparkles,
  LuUndo2,
  LuUsers,
  LuZap,
} from 'react-icons/lu'

import { toaster } from '@/components/ui/toaster'
import {
  ActivateDedicatedSpaceDocument,
  ClaimNetworkDomainDocument,
} from '@/graphql/api/generated'

import { DedicatedSpaceOpeningPanel } from './DedicatedSpaceOpeningPanel'

/**
 * The design's palette for this hero, carried literally rather than through semantic
 * tokens: the mockup builds its accents from ONE brand purple (#7C5CFF) alpha-blended over
 * navy surfaces, and Chakra's `purple.subtle`/`bg.subtle` resolve to something both lighter
 * and colder than that. Light mode keeps the same purple and softens the surfaces.
 */
const BRAND = '#7C5CFF'
// Purple readable on each mode's surfaces: the design's lavender on dark, deeper on light.
const PURPLE_FG = { base: '#6647E8', _dark: '#A78BFA' }
const PURPLE_PILL_BG = { base: '#EEE9FF', _dark: '#2E2453' }
// The right panel and its neutral card — the design's navy inset/card, not near-black.
const PANEL_BG = { base: '#F7F8FA', _dark: '#18212F' }
const CARD_BG = { base: 'white', _dark: '#1F2937' }
const CARD_BD = { base: '#E4E7EC', _dark: '#2A3547' }

/**
 * The activation hero — the design's diptych (frame `settings-branding-empty`), near
 * pixel-for-pixel: pitch, three steps and the CTA on the left; the before/after of what
 * members experience on the right, in a tinted panel.
 *
 * Deliberately no address anywhere: the Communo subdomain is likely transitory for a
 * network that will bring its own domain, so the address question is step 2, asked on the
 * screen that follows the opening.
 *
 * Consent is one deliberate click; the API still demands the slug as `confirmation`, the
 * front supplies it.
 *
 * What follows the click is *not* a redirect. Opening a space takes minutes — an address to
 * reserve, a router to write, two certificates to obtain — and sending someone to that host
 * before it answers used to greet them with a security warning they could not click through.
 * The card hands over to {@link DedicatedSpaceOpening}, which follows the walk live over
 * Mercure and offers the door only once there is a room behind it.
 */
export const DedicatedSpaceActivationCard = ({
  networkIri,
  slug,
}: {
  networkIri: string
  slug: string
}) => {
  const { t } = useTranslation()

  const [opening, setOpening] = useState(false)
  const [customHost, setCustomHost] = useState('')

  const [claim] = useMutation(ClaimNetworkDomainDocument, {
    // A refused custom domain must not read as a refused activation: the space is open either
    // way, and the address can be claimed again later from this very screen.
    onError: (claimError) =>
      toaster.create({
        type: 'warning',
        title: t('networks.settings.domains.activation.customRefused'),
        description: claimError.message,
      }),
  })

  const [activate, { loading }] = useMutation(ActivateDedicatedSpaceDocument, {
    onCompleted: async () => {
      const host = customHost.trim()

      if (host !== '') {
        await claim({ variables: { network: networkIri, host } })
      }

      setOpening(true)
    },
    onError: (mutationError) =>
      toaster.create({ type: 'error', title: mutationError.message }),
  })

  if (opening) {
    return <DedicatedSpaceOpeningPanel slug={slug} networkIri={networkIri} />
  }

  const steps = [
    {
      title: t('networks.settings.domains.activation.steps.open.title'),
      desc: t('networks.settings.domains.activation.steps.open.desc'),
    },
    {
      title: t('networks.settings.domains.activation.steps.address.title'),
      desc: t('networks.settings.domains.activation.steps.address.desc'),
    },
    {
      title: t('networks.settings.domains.activation.steps.brand.title'),
      desc: t('networks.settings.domains.activation.steps.brand.desc'),
    },
  ]

  const reassurances = [
    {
      icon: <LuZap size={13} />,
      text: t('networks.settings.domains.activation.reassurance.instant'),
    },
    {
      icon: <LuUndo2 size={13} />,
      text: t('networks.settings.domains.activation.reassurance.reversible'),
    },
    {
      icon: <LuShieldCheck size={13} />,
      text: t('networks.settings.domains.activation.reassurance.certificate'),
    },
  ]

  const before = [
    {
      icon: <LuSearch size={14} />,
      text: t('networks.settings.domains.activation.before.search'),
    },
    {
      icon: <LuUsers size={14} />,
      text: t('networks.settings.domains.activation.before.members'),
    },
    {
      icon: <LuPalette size={14} />,
      text: t('networks.settings.domains.activation.before.brand'),
    },
  ]

  const after = [
    {
      icon: <LuLock size={14} />,
      text: t('networks.settings.domains.activation.after.search'),
    },
    {
      icon: <LuUsers size={14} />,
      text: t('networks.settings.domains.activation.after.members'),
    },
    {
      icon: <LuPalette size={14} />,
      text: t('networks.settings.domains.activation.after.brand'),
    },
  ]

  return (
    <Card.Root rounded="2xl" overflow="hidden">
      <Flex direction={{ base: 'column', lg: 'row' }} align="stretch">
        <Box flex="1" minW={0} p={{ base: 5, lg: '26px' }}>
          <Badge
            bg={PURPLE_PILL_BG}
            color={PURPLE_FG}
            borderRadius="full"
            px="11px"
            py="4px"
            gap="6px"
            fontWeight="bold"
            fontSize="12px"
          >
            <LuSparkles size={12} />
            {t('networks.settings.domains.activation.badge')}
          </Badge>
          <Heading
            fontSize="24px"
            lineHeight="1.2"
            letterSpacing="-0.015em"
            mt="13px"
          >
            {t('networks.settings.domains.activation.title')}
          </Heading>
          <Text
            color="fg.muted"
            fontSize="13.5px"
            lineHeight="1.45"
            mt="8px"
            maxW="520px"
          >
            {t('networks.settings.domains.activation.lead')}
          </Text>

          <Text
            mt="22px"
            mb="11px"
            fontSize="11.5px"
            fontWeight="bold"
            color="fg.subtle"
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            {t('networks.settings.domains.activation.howTitle')}
          </Text>
          <Stack gap="10px">
            {steps.map((step, index) => (
              <Flex key={step.title} gap="11px" align="flex-start">
                <Flex
                  w="22px"
                  h="22px"
                  borderRadius="full"
                  flexShrink={0}
                  align="center"
                  justify="center"
                  bg={index === 0 ? BRAND : 'transparent'}
                  borderWidth={index === 0 ? '0' : '1.5px'}
                  borderColor="border.emphasized"
                >
                  <Text
                    fontSize="11.5px"
                    fontWeight="extrabold"
                    color={index === 0 ? 'white' : 'fg.subtle'}
                  >
                    {index + 1}
                  </Text>
                </Flex>
                <Box minW={0} pt="1px">
                  <Text
                    fontSize="12.5px"
                    lineHeight="1.45"
                    fontWeight="bold"
                    color={index === 0 ? 'fg' : 'fg.muted'}
                  >
                    {step.title}
                  </Text>
                  <Text
                    fontSize="12px"
                    lineHeight="1.45"
                    color="fg.subtle"
                    mt="1px"
                  >
                    {step.desc}
                  </Text>
                </Box>
              </Flex>
            ))}
          </Stack>

          <Box mt="22px" maxW="26rem">
            <Field.Root>
              <Field.Label>
                {t('networks.settings.domains.activation.customLabel')}
              </Field.Label>
              <Input
                value={customHost}
                onChange={(event) => setCustomHost(event.target.value)}
                placeholder="reseau.mon-domaine.fr"
                fontFamily="mono"
                size="lg"
                borderRadius="xl"
              />
              <Field.HelperText>
                {t('networks.settings.domains.activation.customHelp', { slug })}
              </Field.HelperText>
            </Field.Root>
          </Box>

          <Flex mt="18px">
            <Button
              size="lg"
              borderRadius="full"
              loading={loading}
              onClick={() =>
                void activate({
                  variables: { id: networkIri, confirmation: slug },
                })
              }
            >
              <LuGlobe />
              {t('networks.settings.domains.activation.submit')}
            </Button>
          </Flex>
          <Flex gap="16px" mt="14px" wrap="wrap">
            {reassurances.map((item) => (
              <HStack key={item.text} gap="6px">
                <Box color="green.fg">{item.icon}</Box>
                <Text fontSize="11.5px" color="fg.muted">
                  {item.text}
                </Text>
              </HStack>
            ))}
          </Flex>
        </Box>

        <Box
          w={{ base: 'full', lg: '432px' }}
          flexShrink={0}
          p={{ base: 5, lg: '26px' }}
          bg={PANEL_BG}
          borderColor={CARD_BD}
          borderTopWidth={{ base: '1px', lg: '0' }}
          borderLeftWidth={{ base: '0', lg: '1px' }}
        >
          <Text
            mb="11px"
            fontSize="11.5px"
            fontWeight="bold"
            color="fg.subtle"
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            {t('networks.settings.domains.activation.changeTitle')}
          </Text>

          <Box
            p="14px"
            borderRadius="12px"
            bg={CARD_BG}
            borderWidth="1px"
            borderColor={CARD_BD}
            mb="14px"
          >
            <Text
              mb="10px"
              fontSize="11.5px"
              fontWeight="extrabold"
              color="fg.subtle"
              textTransform="uppercase"
              letterSpacing="0.04em"
            >
              {t('networks.settings.domains.activation.before.label')}
            </Text>
            <Stack gap="9px">
              {before.map((item) => (
                <Flex key={item.text} gap="9px" align="flex-start">
                  <Box color="fg.subtle" mt="2px" flexShrink={0}>
                    {item.icon}
                  </Box>
                  <Text fontSize="12px" lineHeight="1.45" color="fg.muted">
                    {item.text}
                  </Text>
                </Flex>
              ))}
            </Stack>
          </Box>

          <Box
            p="14px"
            borderRadius="12px"
            bg={`${BRAND}14`}
            borderWidth="1px"
            borderColor={`${BRAND}55`}
          >
            <HStack mb="10px" gap="7px">
              <Box color={PURPLE_FG}>
                <LuMoveRight size={13} />
              </Box>
              <Text
                fontSize="11.5px"
                fontWeight="extrabold"
                color={PURPLE_FG}
                textTransform="uppercase"
                letterSpacing="0.04em"
              >
                {t('networks.settings.domains.activation.after.label')}
              </Text>
            </HStack>
            <Stack gap="9px">
              {after.map((item) => (
                <Flex key={item.text} gap="9px" align="flex-start">
                  <Box color={BRAND} mt="2px" flexShrink={0}>
                    {item.icon}
                  </Box>
                  <Text fontSize="12px" lineHeight="1.45" color="fg">
                    {item.text}
                  </Text>
                </Flex>
              ))}
            </Stack>
          </Box>
        </Box>
      </Flex>
    </Card.Root>
  )
}
