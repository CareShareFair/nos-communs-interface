import type { Driver } from 'driver.js'
import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { createProductTourDriver } from '@/productTour/driverFactory'
import { getDriverProgressTemplate } from '@/productTour/driverProgressTemplate'
import { buildNetworkDashboardDriveSteps } from '@/productTour/networkDashboardWelcome/buildDriveSteps'
import { networkDashboardDataTourSelector } from '@/productTour/networkDashboardWelcome/dataTourSelector'
import { NETWORK_DASHBOARD_WELCOME_TOUR_ID } from '@/productTour/tourIds'
import { useProductTourProgress } from '@/productTour/useProductTourProgress'
import { waitForSelector } from '@/productTour/waitForSelector'

export function useNetworkDashboardWelcomeTour(enabled: boolean) {
  const { t, i18n } = useTranslation()
  const { loading, progress, saveProgress } = useProductTourProgress(
    enabled ? NETWORK_DASHBOARD_WELCOME_TOUR_ID : null
  )
  const driverRef = useRef<ReturnType<typeof createProductTourDriver> | null>(
    null
  )

  const detachDriver = useCallback((driver: Driver) => {
    driver.destroy()
    driverRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      if (driverRef.current?.isActive()) {
        driverRef.current.destroy()
      }
      driverRef.current = null
    }
  }, [])

  useEffect(() => {
    const shouldEngage =
      enabled && !loading && !!progress && !progress.completedAt
    if (!shouldEngage) {
      return
    }

    let cancelled = false

    void (async () => {
      try {
        await waitForSelector(networkDashboardDataTourSelector('stats'))
        await waitForSelector(
          networkDashboardDataTourSelector('periodSelector')
        )
        await waitForSelector(networkDashboardDataTourSelector('activity'))
        await waitForSelector(
          networkDashboardDataTourSelector('topCommunities')
        )
        await waitForSelector(networkDashboardDataTourSelector('newMembers'))
        await waitForSelector(networkDashboardDataTourSelector('fleet'))
        await waitForSelector(networkDashboardDataTourSelector('alerts'))

        if (cancelled) {
          return
        }

        const startIndex = progress.currentStepIndex ?? 0
        const popoverTexts = {
          nextBtnText: t('productTour.buttons.next'),
          prevBtnText: t('productTour.buttons.previous'),
          doneBtnText: t('productTour.buttons.done'),
        }

        if (driverRef.current?.isActive()) {
          driverRef.current.destroy()
        }

        const steps = buildNetworkDashboardDriveSteps(t)
        const d = createProductTourDriver(popoverTexts, {
          allowClose: true,
          showProgress: true,
          progressText: getDriverProgressTemplate(i18n),
          onCloseClick: (_el, _step, { driver }) => {
            const currentIndex = driver.getState().activeIndex ?? startIndex
            void saveProgress({
              currentStepIndex: currentIndex,
              completed: false,
              refetch: false,
            })
            detachDriver(driver)
          },
        })
        driverRef.current = d

        d.setSteps(
          steps.map((step, index) => ({
            ...step,
            popover: {
              ...step.popover,
              onNextClick: (_el, _step, { driver }) => {
                const isLast = index === steps.length - 1
                void saveProgress({
                  currentStepIndex: isLast ? index : index + 1,
                  completed: isLast,
                  refetch: isLast,
                })
                if (isLast) {
                  detachDriver(driver)
                } else {
                  driver.moveNext()
                }
              },
            },
          }))
        )
        d.drive(startIndex)
      } catch {
        // Required dashboard sections are not ready yet.
      }
    })()

    return () => {
      cancelled = true
      if (driverRef.current?.isActive()) {
        driverRef.current.destroy()
      }
      driverRef.current = null
    }
  }, [enabled, loading, progress, saveProgress, detachDriver, t, i18n])
}
