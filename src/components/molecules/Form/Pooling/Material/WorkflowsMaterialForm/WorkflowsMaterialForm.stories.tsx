import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import { FormProvider, useForm } from 'react-hook-form'

import {
  ChecklistItemType,
  ChecklistType,
  type EditMaterialFormFormValues,
} from '../types'
import { WorkflowsMaterialForm } from './WorkflowsMaterialForm'

function FormWrapper({
  defaultItems,
}: {
  defaultItems?: EditMaterialFormFormValues['checklistRequirements']
}) {
  const methods = useForm<EditMaterialFormFormValues>({
    defaultValues: {
      checklistRequirements: defaultItems ?? [],
    },
  })
  return (
    <FormProvider {...methods}>
      <Box maxW="640px">
        <WorkflowsMaterialForm />
      </Box>
    </FormProvider>
  )
}

const meta: Meta<typeof WorkflowsMaterialForm> = {
  title: 'molecules/Form/WorkflowsMaterialForm',
  component: WorkflowsMaterialForm,
  render: (args, context) => (
    <FormWrapper
      defaultItems={
        (
          context.args as {
            defaultItems?: EditMaterialFormFormValues['checklistRequirements']
          }
        ).defaultItems
      }
    />
  ),
}

export default meta
type Story = StoryObj<typeof WorkflowsMaterialForm>

export const Empty: Story = {
  name: 'Sans items (état initial)',
  args: {},
}

export const WithItems: Story = {
  name: 'Avec items dans chaque section',
  args: {
    // @ts-expect-error storybook custom arg
    defaultItems: [
      {
        id: '1',
        label: 'Numéro de permis de conduire',
        description: '',
        position: 0,
        checklistType: ChecklistType.Booking,
        itemType: ChecklistItemType.Text,
      },
      {
        id: '2',
        label: 'Vérifier le câble',
        description: 'Inspecter visuellement',
        position: 1,
        checklistType: ChecklistType.Pickup,
        itemType: ChecklistItemType.Checkbox,
      },
      {
        id: '3',
        label: 'Nettoyer le matériel',
        description: 'Passer un chiffon sec',
        position: 2,
        checklistType: ChecklistType.Return,
        itemType: ChecklistItemType.Checkbox,
      },
      {
        id: '4',
        label: 'Photo des dommages',
        description: '',
        position: 3,
        checklistType: ChecklistType.Return,
        itemType: ChecklistItemType.File,
      },
    ],
  },
}
