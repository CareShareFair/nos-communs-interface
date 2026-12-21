import { describe, expect, it } from 'vitest'

import { parsePastedList } from './pasteListParser'

describe('parsePastedList', () => {
  it('splits multi-line paste on newlines and strips bullet prefixes', () => {
    const res = parsePastedList('- Antenne Nord\n• Atelier bois\nClub photo\n')
    expect(res.splitReason).toBe('newline')
    expect(res.items).toEqual(['Antenne Nord', 'Atelier bois', 'Club photo'])
  })

  it('splits comma-separated text and flags splitReason=comma', () => {
    const res = parsePastedList('Antenne Nord, Atelier bois, Club photo')
    expect(res.splitReason).toBe('comma')
    expect(res.items).toEqual(['Antenne Nord', 'Atelier bois', 'Club photo'])
  })

  it('keeps commas inside lines when text is already multi-line', () => {
    const res = parsePastedList('Arts, Culture\nSports, Loisirs')
    expect(res.splitReason).toBe('newline')
    expect(res.items).toEqual(['Arts, Culture', 'Sports, Loisirs'])
  })

  it('returns a single item without splitReason for normal text', () => {
    const res = parsePastedList('Atelier bois')
    expect(res.splitReason).toBeNull()
    expect(res.items).toEqual(['Atelier bois'])
  })
})

