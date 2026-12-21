import { describe, expect, it } from 'vitest'

import {
  availableSuggestions,
  formatCustomFieldValue,
  hasLabel,
  parseCustomFields,
  parseCustomFieldSuggestions,
} from '../customFieldsUtils'

describe('customFieldsUtils', () => {
  it('keeps only well-formed custom fields from the API', () => {
    expect(
      parseCustomFields([
        { label: 'Inventaire', type: 'text', value: 'INV-1' },
        { label: 'Couleur', type: 'color', value: 'red' },
        null,
        { label: 'Garantie', type: 'date' },
      ])
    ).toEqual([
      { label: 'Inventaire', type: 'text', value: 'INV-1' },
      { label: 'Garantie', type: 'date', value: '' },
    ])
    expect(parseCustomFields(undefined)).toEqual([])
  })

  it('parses suggestions and tolerates broken JSON', () => {
    expect(
      parseCustomFieldSuggestions(
        '[{"label":"Inventaire","type":"text","uses":3}]'
      )
    ).toEqual([{ label: 'Inventaire', type: 'text', uses: 3 }])
    expect(parseCustomFieldSuggestions('{nope')).toEqual([])
  })

  it('hides suggestions already on the material, case-insensitively', () => {
    const suggestions = [
      { label: 'Inventaire', type: 'text' as const, uses: 3 },
      { label: 'Marché public', type: 'boolean' as const, uses: 1 },
    ]
    expect(
      availableSuggestions(suggestions, [{ label: ' inventaire ' }])
    ).toEqual([suggestions[1]])
    expect(hasLabel([{ label: 'Marché public' }], 'MARCHÉ PUBLIC')).toBe(true)
  })

  it('formats values for display', () => {
    const labels = { locale: 'fr', yes: 'Oui', no: 'Non' }
    expect(
      formatCustomFieldValue(
        { label: 'b', type: 'boolean', value: 'true' },
        labels
      )
    ).toBe('Oui')
    expect(
      formatCustomFieldValue({ label: 'n', type: 'number', value: '' }, labels)
    ).toBe('—')
    expect(
      formatCustomFieldValue(
        { label: 'd', type: 'date', value: '2027-06-30' },
        labels
      )
    ).toBe('30 juin 2027')
  })
})
