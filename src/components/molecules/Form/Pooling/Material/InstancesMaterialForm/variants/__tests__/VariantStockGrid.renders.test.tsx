import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { vi } from 'vitest'

import { Provider } from '@/components/ui/provider'

import type { EditMaterialFormFormValues } from '../../../types'
import type { VariantAxisDraft } from '../variantsFormUtils'
import { VariantStockGrid } from '../VariantStockGrid'
import { combinationKey } from '../variantStockUtils'

const renders = { form: 0, steppers: 0 }

vi.mock('@/components/ui/stepper-input', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/components/ui/stepper-input')>()
  const Real = actual.StepperInput
  return {
    StepperInput: (props: React.ComponentProps<typeof Real>) => {
      renders.steppers++
      return <Real {...props} />
    },
  }
})

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string, opts?: Record<string, unknown>) =>
      opts ? `${k}(${Object.values(opts).join('|')})` : k,
  }),
}))

vi.mock('../useTagImageVariant', () => ({
  useTagImageVariant: () => ({
    setValueOnImage: vi.fn(),
    removeValueFromImage: vi.fn(),
    loading: false,
  }),
}))

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const axis = (name: string, labels: string[]): VariantAxisDraft => ({
  axisId: name,
  name,
  values: labels.map((label) => ({ valueId: label, label })),
})
// The product owner's case: 7 colours × 6 sizes.
const axes = [
  axis('Couleur', ['A', 'B', 'C', 'D', 'E', 'F', 'G']),
  axis('Taille', ['XS', 'S', 'M', 'L', 'XL', 'XXL']),
]

let methods: UseFormReturn<EditMaterialFormFormValues>

/** The form host: it re-renders the whole edit form in the app. */
function FormHost({ children }: { children: React.ReactNode }) {
  renders.form++
  methods = useForm<EditMaterialFormFormValues>({
    defaultValues: {
      variantAxes: axes,
      variantStock: { [combinationKey(['A', 'XS'])]: 2 },
    } as EditMaterialFormFormValues,
  })
  return (
    <Provider>
      <FormProvider {...methods}>{children}</FormProvider>
    </Provider>
  )
}

const cell = (row: string, column: string) =>
  screen.getByLabelText(`pooling.form.variants.stock.cell(${row}|${column})`)

const plusOf = (input: HTMLElement) =>
  within(input.parentElement as HTMLElement).getAllByRole('button')[1]

describe('VariantStockGrid renders', () => {
  it('re-renders only the clicked cell, then writes the form once', async () => {
    render(
      <FormHost>
        <VariantStockGrid axes={axes} images={[]} />
      </FormHost>
    )
    const input = cell('C', 'M')
    renders.form = 0
    renders.steppers = 0

    await userEvent.click(plusOf(input))

    expect(input).toHaveValue('1')
    expect(renders.steppers).toBe(1)
    expect(renders.form).toBe(0)
    expect(
      screen.getByText('pooling.form.variants.stock.total(3)')
    ).toBeInTheDocument()

    await waitFor(() =>
      expect(methods.getValues('variantStock')).toEqual({
        [combinationKey(['A', 'XS'])]: 2,
        [combinationKey(['C', 'M'])]: 1,
      })
    )
    expect(methods.getFieldState('variantStock').isDirty).toBe(true)
    // The write-back re-renders no cell.
    expect(renders.steppers).toBe(1)
  })
})
