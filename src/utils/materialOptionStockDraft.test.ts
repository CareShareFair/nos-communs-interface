import { describe, expect, it } from 'vitest'

import { materialOptionStockDraftToApiValue } from './materialOptionStockDraft'

describe('materialOptionStockDraftToApiValue', () => {
  it('returns null for unlimited when empty or whitespace', () => {
    expect(materialOptionStockDraftToApiValue('')).toEqual({
      ok: true,
      value: null,
    })
    expect(materialOptionStockDraftToApiValue('   ')).toEqual({
      ok: true,
      value: null,
    })
  })

  it('parses non-negative integers', () => {
    expect(materialOptionStockDraftToApiValue('0')).toEqual({
      ok: true,
      value: 0,
    })
    expect(materialOptionStockDraftToApiValue('42')).toEqual({
      ok: true,
      value: 42,
    })
  })

  it('rejects negative or non-integer', () => {
    expect(materialOptionStockDraftToApiValue('-1')).toEqual({
      ok: false,
      reason: 'invalid',
    })
    expect(materialOptionStockDraftToApiValue('3.5')).toEqual({
      ok: false,
      reason: 'invalid',
    })
    expect(materialOptionStockDraftToApiValue('abc')).toEqual({
      ok: false,
      reason: 'invalid',
    })
  })
})
