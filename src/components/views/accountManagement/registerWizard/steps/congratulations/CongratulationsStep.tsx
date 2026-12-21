import { StepperDiptychLayout } from '@/components/templates/StepperDiptychLayout'

import { useCongratulationsStep } from './useCongratulationsStep'

/**
 * Final wizard screen, reached only by invited users after their account is
 * created at the Preferences step. It keeps the legacy product-tour driven
 * congratulations experience. Non-invited users skip it entirely: they are
 * navigated into the app, where the global ProfileOnboardingGate forces the
 * profile orientation dialog instead.
 */
export const CongratulationsStep = () => {
  const { title, description, right, left } = useCongratulationsStep()

  return (
    <StepperDiptychLayout
      title={title}
      description={description}
      leftElement={left}
      rightElement={right}
    />
  )
}
