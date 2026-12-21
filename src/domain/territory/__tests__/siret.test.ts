import { describe, expect, it } from 'vitest'

import {
  caretAfterDigits,
  formatSiret,
  isValidSiret,
  normalizeSiret,
  sirenOf,
} from '../siret'

describe('normalizeSiret', () => {
  it('keeps the digits people type, at most 14', () => {
    expect(normalizeSiret('200 071 165.000-19')).toBe('20007116500019')
    expect(normalizeSiret('2000711650001999')).toBe('20007116500019')
    expect(normalizeSiret('abc')).toBe('')
  })
})

describe('formatSiret', () => {
  it('groups the digits as XXX XXX XXX XXXXX', () => {
    expect(formatSiret('20007116500019')).toBe('200 071 165 00019')
  })

  it('formats a partial number as it is typed', () => {
    expect(formatSiret('2')).toBe('2')
    expect(formatSiret('2000')).toBe('200 0')
    expect(formatSiret('200071165')).toBe('200 071 165')
    expect(formatSiret('2000711650')).toBe('200 071 165 0')
  })
})

describe('caretAfterDigits', () => {
  it('puts the caret after the same digit once the spaces moved', () => {
    expect(caretAfterDigits('200 071 165', 0)).toBe(0)
    expect(caretAfterDigits('200 071 165', 3)).toBe(3)
    expect(caretAfterDigits('200 071 165', 4)).toBe(5)
    expect(caretAfterDigits('200 071 165', 9)).toBe(11)
    expect(caretAfterDigits('200', 7)).toBe(3)
  })
})

describe('isValidSiret', () => {
  it('accepts a SIRET whose Luhn key is right, spaces or not', () => {
    expect(isValidSiret('20007116500019')).toBe(true)
    expect(isValidSiret('200 071 165 00019')).toBe(true)
    expect(isValidSiret('73282932000074')).toBe(true)
  })

  it('refuses a wrong key, and anything but 14 digits', () => {
    expect(isValidSiret('20007116500018')).toBe(false)
    expect(isValidSiret('2000711650001')).toBe(false)
    expect(isValidSiret('200071165000190')).toBe(false)
    expect(isValidSiret('2000711650001a')).toBe(false)
    expect(isValidSiret('')).toBe(false)
  })

  it("checks La Poste's establishments on the sum of their digits, like the API", () => {
    // Sum is a multiple of 5, Luhn key wrong: valid for La Poste only.
    expect(isValidSiret('35600000012300')).toBe(true)
    expect(isValidSiret('35600000049837')).toBe(true)
    // Luhn key right, sum not a multiple of 5: refused for La Poste.
    expect(isValidSiret('35600000012340')).toBe(false)
  })
})

describe('sirenOf', () => {
  it('is the first nine digits', () => {
    expect(sirenOf('200 071 165 00019')).toBe('200071165')
  })
})
