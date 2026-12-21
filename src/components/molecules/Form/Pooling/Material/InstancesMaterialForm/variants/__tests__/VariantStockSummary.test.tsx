import { screen, within } from '@testing-library/react'
import { vi } from 'vitest'

import type { MaterialInstanceDraft } from '../../../types'
import { renderWithForm } from '../../__tests__/formTestUtils'
import type { VariantAxisDraft } from '../variantsFormUtils'
import { VariantStockSummary } from '../VariantStockSummary'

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

const unit = (variantTags?: Record<string, string>): MaterialInstanceDraft => ({
  serialNumber: '',
  ...(variantTags ? { variantTags } : {}),
})

const rowCells = (label: string) =>
  within(screen.getByText(label).closest('tr') as HTMLElement)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

describe('VariantStockSummary', () => {
  it('counts the units carrying a complete combination only', () => {
    renderWithForm(
      <VariantStockSummary
        axes={[color, size]}
        drafts={[
          unit({ Couleur: 'Rouge', Taille: 'S' }),
          unit({ Couleur: 'rouge', Taille: 'S' }),
          unit({ Couleur: 'Bleu', Taille: 'M' }),
          unit({ Couleur: 'Bleu' }),
          unit({ Couleur: 'Bleu', Taille: '' }),
          unit(),
        ]}
      />
    )
    expect(
      screen.getByText('pooling.form.variants.units.summaryTitle')
    ).toBeInTheDocument()
    expect(rowCells('Rouge')).toEqual(['Rouge', '2', '–'])
    expect(rowCells('Bleu')).toEqual(['Bleu', '–', '1'])
    expect(
      screen.getByText('pooling.form.variants.units.summaryHint')
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.form.variants.units.incomplete(3)')
    ).toBeInTheDocument()
  })

  it('hides the incomplete line when every unit is tagged', () => {
    renderWithForm(
      <VariantStockSummary
        axes={[color]}
        drafts={[unit({ Couleur: 'Rouge' }), unit({ Couleur: 'Bleu' })]}
      />
    )
    expect(rowCells('Rouge')).toEqual(['Rouge', '1'])
    expect(
      screen.queryByText(/pooling\.form\.variants\.units\.incomplete/)
    ).not.toBeInTheDocument()
  })
})
