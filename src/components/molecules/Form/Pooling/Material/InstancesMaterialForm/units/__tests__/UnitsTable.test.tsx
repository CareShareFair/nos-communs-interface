import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useFormContext } from 'react-hook-form'
import { vi } from 'vitest'

import type {
  EditMaterialFormFormValues,
  MaterialInstanceDraft,
} from '../../../types'
import { renderWithForm } from '../../__tests__/formTestUtils'
import type { VariantAxisDraft } from '../../variants/variantsFormUtils'
import { UnitsTable } from '../UnitsTable'
import { useUnitsDraft } from '../useUnitsDraft'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string, opts?: Record<string, unknown>) =>
      opts ? `${k}(${Object.values(opts).join('|')})` : k,
  }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const color: VariantAxisDraft = {
  axisId: 'color',
  name: 'Couleur',
  values: [
    { valueId: 'red', label: 'Rouge' },
    { valueId: 'blue', label: 'Bleu' },
  ],
}
const size: VariantAxisDraft = {
  axisId: 'size',
  name: 'Taille',
  values: [
    { valueId: 's', label: 'S' },
    { valueId: 'm', label: 'M' },
  ],
}

/** Accessible name of a row's select, as rendered by the mocked `t`. */
const selectLabel = (axis: string, row: number) =>
  `pooling.form.variants.units.selectLabel(${axis}|${row})`

let drafts: EditMaterialFormFormValues['instancesDraft']

/** Wires the table to the form the way InstancesMaterialForm does. */
function Harness() {
  const units = useUnitsDraft()
  const { watch } = useFormContext<EditMaterialFormFormValues>()
  drafts = watch('instancesDraft')
  return (
    <UnitsTable
      fields={units.fields}
      instances={units.instances}
      addCount={units.addCount}
      onAddCountChange={units.setAddCount}
      onAddInstances={units.addInstances}
      onMenuAction={units.handleMenuAction}
    />
  )
}

const unit = (
  serialNumber: string,
  variantTags?: Record<string, string>
): MaterialInstanceDraft => ({
  serialNumber,
  status: 'active',
  ...(variantTags ? { variantTags } : {}),
})

const renderTable = (
  variantAxes: VariantAxisDraft[],
  instancesDraft: MaterialInstanceDraft[]
) => renderWithForm(<Harness />, { variantAxes, instancesDraft })

describe('UnitsTable', () => {
  it('has no variant column without axes', () => {
    renderTable([], [unit('A-1')])
    expect(screen.getAllByRole('columnheader')).toHaveLength(4)
    expect(screen.queryByLabelText(selectLabel('Couleur', 1))).toBeNull()
  })

  it('adds one column per axis between the identifier and the status', () => {
    renderTable([color, size], [unit('A-1', { Couleur: 'Bleu' })])
    const headers = screen
      .getAllByRole('columnheader')
      .map((header) => header.textContent)
    expect(headers).toEqual([
      '#',
      'pooling.form.options.instances.serialNumber',
      'Couleur',
      'Taille',
      'pooling.form.options.instances.status',
      '',
    ])
    expect(screen.getByLabelText(selectLabel('Couleur', 1))).toHaveValue('Bleu')
    expect(screen.getByLabelText(selectLabel('Taille', 1))).toHaveValue('')
    expect(
      screen.getAllByRole('option', {
        name: 'pooling.form.variants.units.none',
      })
    ).toHaveLength(2)
  })

  it('writes the unit tags when an inline select changes', async () => {
    renderTable([color, size], [unit('A-1', { Couleur: 'Rouge' }), unit('A-2')])
    await userEvent.selectOptions(
      screen.getByLabelText(selectLabel('Taille', 2)),
      'M'
    )
    expect(drafts?.[1].variantTags).toEqual({ Taille: 'M' })

    await userEvent.selectOptions(
      screen.getByLabelText(selectLabel('Taille', 1)),
      'S'
    )
    expect(drafts?.[0].variantTags).toEqual({ Couleur: 'Rouge', Taille: 'S' })
  })
})
