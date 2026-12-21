import { useCallback, useEffect, useMemo, useRef } from 'react'

import { TrackingService } from '@/services/tracking'

/** The creation flows measured step by step (see the PostHog "Création" dashboards). */
export type CreationFlow = 'network_creation' | 'community_creation'

/** Where a creation flow was opened from: the same wizard serves several screens. */
export type CreationSource =
  | 'page'
  | 'onboarding'
  | 'network_wizard'
  | 'network_manager'
  | 'sub_community'
  | 'admin'

type Properties = Record<string, string | number | boolean | null | undefined>

/**
 * One event per moment of a creation flow, all prefixed with the flow and carrying `source`:
 *
 * - `<flow>_opened` on mount, `<flow>_step_viewed` on each step (1-based `step`, `step_name`);
 * - `<flow>_step_blocked` when "next" is refused, with the fields in error;
 * - `<flow>_submitted`, then `<flow>_completed` or `<flow>_failed` (`stage`, `reason`);
 * - `<flow>_abandoned` when the flow goes away before completing — unmounted, or the page
 *   closed (sent as a beacon) — with the last step and whether it was ever submitted.
 *
 * What was actually created is counted by the API (`network_created`, `community_created`):
 * these events say where people stop on the way.
 */
export const useCreationFunnelTracking = (
  flow: CreationFlow,
  {
    source,
    stepNames,
    currentStep,
  }: {
    source: CreationSource
    stepNames: readonly string[]
    /** 0-based index of the step on screen */
    currentStep: number
  }
) => {
  const state = useRef({
    completed: false,
    submitted: false,
    failed: false,
    abandonedSent: false,
    step: currentStep,
  })
  state.current.step = currentStep

  const capture = useCallback(
    (moment: string, properties: Properties = {}, sendBeacon = false) => {
      TrackingService.captureEvent(
        `${flow}_${moment}`,
        { source, ...properties },
        { sendBeacon }
      )
    },
    [flow, source]
  )

  const stepProperties = useCallback(
    (index: number): Properties => ({
      step: index + 1,
      step_name: stepNames[index] ?? null,
      steps_total: stepNames.length,
    }),
    [stepNames]
  )

  // Opened once, abandoned when the flow goes away unfinished.
  useEffect(() => {
    const flowState = state.current
    capture('opened')

    const abandon = (sendBeacon: boolean) => {
      if (flowState.completed || flowState.abandonedSent) return
      flowState.abandonedSent = true
      capture(
        'abandoned',
        {
          ...stepProperties(flowState.step),
          submitted: flowState.submitted,
          failed: flowState.failed,
        },
        sendBeacon
      )
    }
    const onPageHide = () => abandon(true)
    window.addEventListener('pagehide', onPageHide)

    return () => {
      window.removeEventListener('pagehide', onPageHide)
      abandon(false)
    }
    // Mount and unmount only: the step is read from the ref.
  }, [])

  useEffect(() => {
    capture('step_viewed', stepProperties(currentStep))
  }, [capture, currentStep, stepProperties])

  const stepBlocked = useCallback(
    (fields: readonly string[]) => {
      capture('step_blocked', {
        ...stepProperties(state.current.step),
        fields: fields.join(','),
      })
    },
    [capture, stepProperties]
  )

  const submitted = useCallback(
    (properties: Properties = {}) => {
      state.current.submitted = true
      capture('submitted', properties)
    },
    [capture]
  )

  const completed = useCallback(
    (properties: Properties = {}) => {
      state.current.completed = true
      capture('completed', properties)
    },
    [capture]
  )

  const failed = useCallback(
    (stage: string, reason: string, properties: Properties = {}) => {
      state.current.failed = true
      capture('failed', { stage, reason, ...properties })
    },
    [capture]
  )

  return useMemo(
    () => ({ stepBlocked, submitted, completed, failed }),
    [stepBlocked, submitted, completed, failed]
  )
}
