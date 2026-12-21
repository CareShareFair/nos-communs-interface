import { Box } from '@chakra-ui/react'
import React from 'react'

import { StepperDiptychLayout } from '@/components/templates/StepperDiptychLayout'
import { useTemplatesStep } from '@/components/views/accountManagement/registerWizard/steps/5templates/useTemplatesStep'

export const TemplatesStep = () => {
  const { title, description, right, left, navigation } = useTemplatesStep()
  return (
    <Box position="relative">
      <StepperDiptychLayout
        title={title}
        description={description}
        leftElement={left}
        rightElement={right}
      />
      {navigation}
    </Box>
  )
}
