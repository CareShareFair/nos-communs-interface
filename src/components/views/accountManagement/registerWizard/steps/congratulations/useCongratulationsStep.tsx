import { Box, Stack } from '@chakra-ui/react'
import type { Driver } from 'driver.js'
import { useStateMachine } from 'little-state-machine'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaPlus, FaSearch } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { InfoButton, RainbowButton } from '@/components/atoms/Button'
import { Heading } from '@/components/atoms/Heading'
import { GradientPlaceholder } from '@/components/templates/gradient-placeholder'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import { createProductTourDriver } from '@/productTour/driverFactory'
import { waitForSelector } from '@/productTour/waitForSelector'
import {
  CommunitiesRoutes,
  NetworksRoutes,
  PoolingRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate } from '@/routing'
import { bookingSuccessConfettiPreset } from '@/utils/confetti/bookingSuccessConfettiPreset'
import { fireViewportConfettiNearToastStack } from '@/utils/confetti/viewportConfetti'

import { InvitedCommunitiesList } from './InvitedCommunitiesList'
import { useInvitedCommunities } from './useInvitedCommunities'

const META = () => {
  const { t } = useTranslation()

  return {
    title: t('register.wizard.congratulations.title'),
    description: t('register.wizard.congratulations.description'),
  }
}

export const useCongratulationsStep = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const auth = useAuth()
  const { switchContext } = useSwitchContext()
  const { state } = useStateMachine()

  const invited = useInvitedCommunities()

  const invitedNetworkSlug = state.invitedNetworkSlug
  const firstAcceptedCommunitySlug = invited.firstAcceptedCommunitySlug
  const invitedCircleSlug = state.invitedCircleSlug
  const targetCommunitySlug = firstAcceptedCommunitySlug ?? invitedCircleSlug
  const hasDashboardTarget = Boolean(invitedNetworkSlug || targetCommunitySlug)
  const showSearchMaterialButton = !invitedNetworkSlug
  const dashboardPath = invitedNetworkSlug
    ? generatePath(NetworksRoutes.Dashboard, { slug: invitedNetworkSlug })
    : targetCommunitySlug
      ? generatePath(CommunitiesRoutes.Dashboard, { slug: targetCommunitySlug })
      : null
  const primaryActionPath = auth.user
    ? hasDashboardTarget && dashboardPath
      ? dashboardPath
      : PoolingRoutes.New
    : UserRoutes.Login
  const networkTourStartedRef = useRef(false)
  const [networkTourRetryTick, setNetworkTourRetryTick] = useState(0)
  const networkIri = invitedNetworkSlug
    ? generatePath(NetworksRoutes.IRI, { slug: invitedNetworkSlug })
    : null

  const handleContinueToDashboard = async () => {
    if (invitedNetworkSlug && networkIri) {
      try {
        await switchContext(networkIri, state.invitedNetworkName ?? null)
      } catch {
        // Fallback: keep navigation flow even if switch request fails.
      }
    }
    navigate(primaryActionPath)
  }

  useEffect(() => {
    fireViewportConfettiNearToastStack(bookingSuccessConfettiPreset)
  }, [])

  useEffect(() => {
    if (
      !invitedNetworkSlug ||
      !dashboardPath ||
      networkTourStartedRef.current
    ) {
      return
    }
    if (!auth.user?.id) {
      console.info('[register-network-tour] waiting for auth user')
      return
    }

    let cancelled = false
    let driverInstance: ReturnType<typeof createProductTourDriver> | null = null

    const detachDriver = (driver: Driver) => {
      driver.destroy()
      driverInstance = null
    }

    const popoverTexts = {
      nextBtnText: t('productTour.buttons.next'),
      prevBtnText: t('productTour.buttons.previous'),
      doneBtnText: t('productTour.buttons.done'),
    }

    void (async () => {
      try {
        if (invitedNetworkSlug) {
          localStorage.setItem('register_network_tour_slug', invitedNetworkSlug)
        }
        const trigger = document.querySelector(
          '[data-tour="global-context-switch-trigger"]'
        ) as HTMLElement | null
        if (trigger) {
          trigger.click()
        }

        await waitForSelector('[data-tour="register-network-continue"]', 15000)
        await waitForSelector(
          '[data-tour="user-menu-context-switch-section"]',
          6000
        )
        await waitForSelector(
          '[data-tour="user-menu-context-switch-network-item"]',
          6000
        )
        await new Promise((resolve) => window.requestAnimationFrame(resolve))
        await new Promise((resolve) => window.requestAnimationFrame(resolve))
        if (cancelled) {
          return
        }

        const hasContextSwitchNetworkItem = Boolean(
          document.querySelector(
            '[data-tour="user-menu-context-switch-network-item"]'
          )
        )
        console.info('[register-network-tour] launch attempt', {
          retryTick: networkTourRetryTick,
          hasContextSwitchNetworkItem,
        })

        const d = createProductTourDriver(popoverTexts, {
          allowClose: true,
          showProgress: false,
          onCloseClick: (_el, _step, { driver }) => {
            detachDriver(driver)
          },
        })
        driverInstance = d
        d.setSteps([
          ...(hasContextSwitchNetworkItem
            ? [
                {
                  element:
                    '[data-tour="user-menu-context-switch-network-item"]',
                  popover: {
                    title: t(
                      'productTour.registerNetworkContextSwitch.contextSwitcher.title'
                    ),
                    description: t(
                      'productTour.registerNetworkContextSwitch.contextSwitcher.description'
                    ),
                    side: 'bottom' as const,
                  },
                },
              ]
            : []),
          {
            element: '[data-tour="register-network-continue"]',
            popover: {
              title: t(
                'productTour.registerNetworkContextSwitch.continue.title'
              ),
              description: t(
                'productTour.registerNetworkContextSwitch.continue.description'
              ),
              side: 'top',
              onNextClick: async (_el, _step, { driver }) => {
                detachDriver(driver)
                await handleContinueToDashboard()
              },
            },
          },
        ])
        networkTourStartedRef.current = true
        d.drive(0)
      } catch {
        console.warn('[register-network-tour] launch failed', {
          retryTick: networkTourRetryTick,
        })
        if (!cancelled && networkTourRetryTick < 6) {
          window.setTimeout(() => {
            setNetworkTourRetryTick((prev) => prev + 1)
          }, 1500)
        }
      }
    })()

    return () => {
      cancelled = true
      if (driverInstance?.isActive()) {
        driverInstance.destroy()
      }
      localStorage.removeItem('register_network_tour_slug')
      driverInstance = null
    }
  }, [
    invitedNetworkSlug,
    dashboardPath,
    auth.user?.id,
    networkTourRetryTick,
    networkIri,
    state.invitedNetworkName,
    primaryActionPath,
    switchContext,
    t,
    navigate,
  ])

  return {
    ...META(),
    right: (
      <GradientPlaceholder color1="brand.400" color2="orange.400">
        <Stack>
          <Heading size="7xl" py="6" color="white">
            {t('register.wizard.congratulations.welcome')}
          </Heading>
        </Stack>
      </GradientPlaceholder>
    ),
    left: (
      <Box mt="8" minH={{ base: 'auto', md: '200px' }} gap={15}>
        <InvitedCommunitiesList invited={invited} />
        <Stack direction={{ base: 'column', sm: 'row' }} gap="4" mt="8">
          {showSearchMaterialButton && (
            <InfoButton
              key="searchMaterialBtn"
              rounded="full"
              size="lg"
              asChild
            >
              <Link to={PoolingRoutes.Search}>
                <FaSearch />
                {t('home.hero.button.iSearch')}
              </Link>
            </InfoButton>
          )}
          <RainbowButton
            key="addMaterialBtn"
            size="lg"
            onClick={() => {
              if (!auth.user) toast.info(t('global:please.login'))
            }}
            asChild
          >
            <Link
              to={primaryActionPath}
              data-tour={
                invitedNetworkSlug ? 'register-network-continue' : undefined
              }
              onClick={async (event) => {
                if (!invitedNetworkSlug) {
                  return
                }
                event.preventDefault()
                await handleContinueToDashboard()
              }}
            >
              <FaPlus />
              {hasDashboardTarget
                ? invitedNetworkSlug
                  ? t('register.wizard.congratulations.openNetworkDashboard')
                  : t('register.wizard.congratulations.openCommunityDashboard')
                : t('home.hero.button.iPropose')}
            </Link>
          </RainbowButton>
        </Stack>
      </Box>
    ),
  }
}
