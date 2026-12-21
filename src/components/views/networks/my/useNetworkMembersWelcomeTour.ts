import type { Driver } from 'driver.js'
import { useQueryState } from 'nuqs'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

import { createProductTourDriver } from '@/productTour/driverFactory'
import { getDriverProgressTemplate } from '@/productTour/driverProgressTemplate'
import {
  buildModalDriveSteps,
  buildShellDriveSteps,
  buildWelcomeDriveSteps,
} from '@/productTour/networkMembersWelcome/buildDriveSteps'
import { networkMembersDataTourSelector } from '@/productTour/networkMembersWelcome/dataTourSelector'
import { NETWORK_MEMBERS_WELCOME_STEP_INDEX } from '@/productTour/networkMembersWelcome/stepIndices'
import {
  NETWORK_MEMBERS_WELCOME_TOUR_ID,
  PRODUCT_TOUR_QUERY_PARAM,
} from '@/productTour/tourIds'
import { productTourParser } from '@/productTour/tourSearchParams'
import { useProductTourProgress } from '@/productTour/useProductTourProgress'
import { waitForSelector } from '@/productTour/waitForSelector'

const STEP = NETWORK_MEMBERS_WELCOME_STEP_INDEX
const tourSel = networkMembersDataTourSelector

type Params = {
  enabled: boolean
  inviteModalIsOpen: boolean
  setInviteModalOpen: (open: boolean) => void
}

/**
 * Welcome + invite + members overview for network admins (Driver.js + server progress).
 * Runs on first visits until completed, not only after the network creation wizard.
 */
export function useNetworkMembersWelcomeTour({
  enabled,
  inviteModalIsOpen,
  setInviteModalOpen,
}: Params) {
  const { t, i18n } = useTranslation()
  const [productTour, setProductTour] = useQueryState(
    PRODUCT_TOUR_QUERY_PARAM,
    productTourParser
  )
  const [urlKickoff, setUrlKickoff] = useState(false)
  const [tourCursor, setTourCursor] = useState<number | null>(null)

  const driverRef = useRef<ReturnType<typeof createProductTourDriver> | null>(
    null
  )
  const syncedWelcomeModalOpenRef = useRef(false)
  const setModalRef = useRef(setInviteModalOpen)
  setModalRef.current = setInviteModalOpen

  const detachDriver = useCallback((driver: Driver) => {
    driver.destroy()
    driverRef.current = null
  }, [])

  useLayoutEffect(() => {
    if (productTour !== NETWORK_MEMBERS_WELCOME_TOUR_ID) {
      return
    }
    setUrlKickoff(true)
    // Consume the param: clearing it (null) removes it from the URL (replace).
    void setProductTour(null)
  }, [productTour, setProductTour])

  const shouldLoadProgress = enabled || urlKickoff
  const { loading, progress, saveProgress } = useProductTourProgress(
    shouldLoadProgress ? NETWORK_MEMBERS_WELCOME_TOUR_ID : null
  )

  const destroyDriver = useCallback(() => {
    if (driverRef.current?.isActive()) {
      driverRef.current.destroy()
    }
    driverRef.current = null
  }, [])

  const shouldEngage =
    enabled && !loading && !!progress && !progress.completedAt

  const persistServer = useCallback(
    async (
      nextIndex: number,
      completed: boolean,
      refetchAfter: boolean
    ): Promise<void> => {
      await saveProgress({
        currentStepIndex: nextIndex,
        completed,
        refetch: refetchAfter,
      })
    },
    [saveProgress]
  )

  useEffect(() => {
    if (!shouldEngage) {
      setTourCursor(null)
      return
    }
    setTourCursor((prev) => {
      if (prev !== null) {
        return prev
      }
      const persisted = progress!.currentStepIndex ?? STEP.WELCOME
      // Migrate legacy share-link step to context step.
      return persisted === STEP.SHARE ? STEP.CONTEXT : persisted
    })
  }, [shouldEngage, progress])

  useEffect(() => {
    return () => {
      destroyDriver()
    }
  }, [destroyDriver])

  useEffect(() => {
    if (!shouldEngage) {
      syncedWelcomeModalOpenRef.current = false
      return
    }
    if (tourCursor !== STEP.WELCOME) {
      syncedWelcomeModalOpenRef.current = false
      return
    }
    if (!inviteModalIsOpen) {
      syncedWelcomeModalOpenRef.current = false
      return
    }
    if (syncedWelcomeModalOpenRef.current) {
      return
    }
    syncedWelcomeModalOpenRef.current = true
    void persistServer(STEP.FORM, false, false)
    setTourCursor(STEP.FORM)
    destroyDriver()
  }, [
    shouldEngage,
    tourCursor,
    inviteModalIsOpen,
    persistServer,
    destroyDriver,
  ])

  const popoverTexts = {
    nextBtnText: t('productTour.buttons.next'),
    prevBtnText: t('productTour.buttons.previous'),
    doneBtnText: t('productTour.buttons.done'),
  }

  useEffect(() => {
    if (!shouldEngage || tourCursor !== STEP.WELCOME || inviteModalIsOpen) {
      return
    }
    let cancelled = false

    void (async () => {
      try {
        await waitForSelector(tourSel('invite'))
        if (cancelled) {
          return
        }
        destroyDriver()
        const d = createProductTourDriver(popoverTexts, {
          allowClose: true,
          showProgress: false,
          onCloseClick: (_el, _step, { driver }) => {
            void persistServer(STEP.WELCOME, false, false)
            detachDriver(driver)
          },
        })
        driverRef.current = d
        d.setSteps(
          buildWelcomeDriveSteps(t, popoverTexts, {
            persist: persistServer,
            detachDriver,
            openInvitationModal: () => setModalRef.current(true),
            setTourCursor,
          })
        )
        d.drive(0)
      } catch {
        // Missing DOM (e.g. permissions): skip tour quietly
      }
    })()

    return () => {
      cancelled = true
      destroyDriver()
    }
  }, [
    shouldEngage,
    tourCursor,
    inviteModalIsOpen,
    persistServer,
    destroyDriver,
    detachDriver,
    t,
    popoverTexts.nextBtnText,
    popoverTexts.prevBtnText,
    popoverTexts.doneBtnText,
  ])

  useEffect(() => {
    if (!shouldEngage) {
      return
    }
    if (tourCursor !== STEP.FORM) {
      return
    }
    if (!inviteModalIsOpen) {
      return
    }
    let cancelled = false

    void (async () => {
      try {
        await waitForSelector(tourSel('invitationForm'))
        if (cancelled) {
          return
        }
        destroyDriver()
        const d = createProductTourDriver(popoverTexts, {
          allowClose: true,
          showProgress: true,
          progressText: getDriverProgressTemplate(i18n),
          onCloseClick: (_el, _step, { driver }) => {
            void persistServer(tourCursor, false, false)
            detachDriver(driver)
          },
        })
        driverRef.current = d
        d.setSteps(
          buildModalDriveSteps(t, {
            persist: persistServer,
            detachDriver,
            setTourCursor,
          })
        )
        d.drive(0)
      } catch {
        // Dialog not ready
      }
    })()

    return () => {
      cancelled = true
      destroyDriver()
    }
  }, [
    shouldEngage,
    tourCursor,
    inviteModalIsOpen,
    persistServer,
    destroyDriver,
    detachDriver,
    t,
    popoverTexts.nextBtnText,
    popoverTexts.prevBtnText,
    popoverTexts.doneBtnText,
    i18n.language,
  ])

  useEffect(() => {
    if (!shouldEngage) {
      return
    }
    if (tourCursor !== STEP.CONTEXT && tourCursor !== STEP.LIST) {
      return
    }
    if (inviteModalIsOpen) {
      return
    }
    let cancelled = false

    void (async () => {
      try {
        await waitForSelector(tourSel('contextSwitcher'))
        await waitForSelector(tourSel('membersList'))
        if (cancelled) {
          return
        }
        destroyDriver()
        const d = createProductTourDriver(popoverTexts, {
          allowClose: true,
          showProgress: true,
          progressText: getDriverProgressTemplate(i18n),
          onCloseClick: (_el, _step, { driver }) => {
            void persistServer(tourCursor, false, false)
            detachDriver(driver)
          },
        })
        driverRef.current = d
        d.setSteps(
          buildShellDriveSteps(t, {
            persist: persistServer,
            detachDriver,
            setTourCursor,
          })
        )
        d.drive(tourCursor === STEP.LIST ? 1 : 0)
      } catch {
        // Layout not ready
      }
    })()

    return () => {
      cancelled = true
      destroyDriver()
    }
  }, [
    shouldEngage,
    tourCursor,
    inviteModalIsOpen,
    persistServer,
    destroyDriver,
    detachDriver,
    t,
    popoverTexts.nextBtnText,
    popoverTexts.prevBtnText,
    popoverTexts.doneBtnText,
    i18n.language,
  ])

  useEffect(() => {
    if (!shouldEngage) {
      return
    }
    if (tourCursor !== STEP.FORM) {
      return
    }
    if (!inviteModalIsOpen) {
      setInviteModalOpen(true)
    }
  }, [shouldEngage, tourCursor, inviteModalIsOpen, setInviteModalOpen])
}
