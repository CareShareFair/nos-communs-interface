import { describe, expect, it } from 'vitest'

import { parseNetworkCommunityImportRows } from '../networkImportParser'

describe('parseNetworkCommunityImportRows', () => {
  it('accepts Slug header case-insensitively and deduplicates slugs', () => {
    const result = parseNetworkCommunityImportRows([
      ['Name', 'Slug'],
      ['A', '  Alpha  '],
      ['B', 'alpha'],
      ['C', 'beta'],
    ])
    expect(result).toEqual({ ok: true, slugs: ['alpha', 'beta'] })
  })

  it('fails when slug column is missing', () => {
    const result = parseNetworkCommunityImportRows([
      ['name', 'other'],
      ['x', 'y'],
    ])
    expect(result).toEqual({
      ok: false,
      errorKey: 'networks.wizard.composition.import.errors.missingSlugColumn',
    })
  })

  it('fails when there are no data rows with slugs', () => {
    const result = parseNetworkCommunityImportRows([['slug'], ['']])
    expect(result).toEqual({
      ok: false,
      errorKey: 'networks.wizard.composition.import.errors.noRows',
    })
  })

  it('fails on empty sheet', () => {
    const result = parseNetworkCommunityImportRows([])
    expect(result).toEqual({
      ok: false,
      errorKey: 'networks.wizard.composition.import.errors.invalidFile',
    })
  })
})
