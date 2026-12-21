import { describe, expect, it } from 'vitest'

import {
  formatPopulation,
  normalizePopulationInput,
  parsePopulation,
} from '../population'

describe('population helpers', () => {
  it('formats a population in the reader’s language', () => {
    expect(formatPopulation(54372, 'fr').replace(/\s/g, ' ')).toBe('54 372')
    expect(formatPopulation(54372, 'en')).toBe('54,372')
  })

  it('keeps the digits of a typed population, without leading zeros', () => {
    expect(normalizePopulationInput('54 372')).toBe('54372')
    expect(normalizePopulationInput('007')).toBe('7')
    expect(normalizePopulationInput('0')).toBe('0')
  })

  it('reads only a positive whole number', () => {
    expect(parsePopulation('54 372')).toBe(54372)
    expect(parsePopulation('0')).toBeNull()
    expect(parsePopulation('')).toBeNull()
    expect(parsePopulation(undefined)).toBeNull()
  })
})
