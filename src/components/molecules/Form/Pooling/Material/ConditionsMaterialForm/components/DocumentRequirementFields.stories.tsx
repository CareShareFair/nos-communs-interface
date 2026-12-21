import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React, { useState } from 'react'

import { BookingDocumentKind } from '@/graphql/api/generated'

import { DocumentRequirementFields } from './DocumentRequirementFields'

const meta: Meta<typeof DocumentRequirementFields> = {
  title: 'Molecules/Form/Pooling/Material/DocumentRequirementFields',
  component: DocumentRequirementFields,
  decorators: [
    (Story) => (
      <Box p={4} maxW="600px" bg="white" _dark={{ bg: 'gray.800' }}>
        <Story />
      </Box>
    ),
  ],
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof DocumentRequirementFields>

function DefaultStory() {
  const [docType, setDocType] = useState<BookingDocumentKind | null>(
    BookingDocumentKind.Contract
  )
  const [insurance, setInsurance] = useState(false)

  return (
    <DocumentRequirementFields
      documentType={docType}
      onDocumentTypeChange={setDocType}
      isDocumentTypeDisabled={false}
      insuranceRequired={insurance}
      onInsuranceRequiredChange={setInsurance}
    />
  )
}

function DisabledDocumentTypeStory() {
  const [insurance, setInsurance] = useState(true)

  return (
    <DocumentRequirementFields
      documentType={BookingDocumentKind.Report}
      onDocumentTypeChange={() => {}}
      isDocumentTypeDisabled={true}
      insuranceRequired={insurance}
      onInsuranceRequiredChange={setInsurance}
    />
  )
}

export const Default: Story = {
  render: () => <DefaultStory />,
}

export const DisabledDocumentType: Story = {
  render: () => <DisabledDocumentTypeStory />,
}
