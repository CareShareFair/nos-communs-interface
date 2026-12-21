import { render } from '@testing-library/react'
import * as React from 'react'
import { FormProvider, useForm } from 'react-hook-form'

import { Provider } from '@/components/ui/provider'

import type { EditMaterialFormFormValues } from '../../types'

type FormValues = Partial<EditMaterialFormFormValues>

/** Chakra provider + a material form seeded with `defaultValues`. */
export function createFormWrapper(defaultValues: FormValues = {}) {
  return function FormWrapper({ children }: { children?: React.ReactNode }) {
    const methods = useForm<EditMaterialFormFormValues>({
      defaultValues: defaultValues as EditMaterialFormFormValues,
    })
    return (
      <Provider>
        <FormProvider {...methods}>{children}</FormProvider>
      </Provider>
    )
  }
}

export const renderWithForm = (
  ui: React.ReactElement,
  defaultValues: FormValues = {}
) => render(ui, { wrapper: createFormWrapper(defaultValues) })
