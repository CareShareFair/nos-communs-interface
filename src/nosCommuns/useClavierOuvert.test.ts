import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CREATION_PAR_DEFAUT } from './listingType'
import { ouvreLeClavier, useClavierOuvert } from './useClavierOuvert'

const tactile = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({ matches, addEventListener: vi.fn() })
  )

describe('ouvreLeClavier', () => {
  it('reconnaît les champs où l’on écrit, pas les cases ni les boutons', () => {
    const texte = document.createElement('input')
    const caseACocher = document.createElement('input')
    caseACocher.type = 'checkbox'
    const lectureSeule = document.createElement('textarea')
    lectureSeule.readOnly = true
    expect(ouvreLeClavier(texte)).toBe(true)
    expect(ouvreLeClavier(document.createElement('textarea'))).toBe(true)
    expect(ouvreLeClavier(caseACocher)).toBe(false)
    expect(ouvreLeClavier(lectureSeule)).toBe(false)
    expect(ouvreLeClavier(document.createElement('button'))).toBe(false)
    expect(ouvreLeClavier(null)).toBe(false)
  })
})

describe('useClavierOuvert', () => {
  let champ: HTMLInputElement
  beforeEach(() => {
    champ = document.createElement('input')
    document.body.appendChild(champ)
  })
  afterEach(() => {
    champ.remove()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('suit le focus d’un champ sur écran tactile', () => {
    tactile(true)
    vi.useFakeTimers()
    const { result } = renderHook(() => useClavierOuvert())
    expect(result.current).toBe(false)
    act(() => champ.focus())
    expect(result.current).toBe(true)
    act(() => {
      champ.blur()
      vi.runAllTimers()
    })
    expect(result.current).toBe(false)
  })

  it('relit l’état au changement de page, même sans sortie de champ signalée', () => {
    tactile(true)
    const { result, rerender } = renderHook(
      ({ page }) => useClavierOuvert(page),
      { initialProps: { page: '/pooling/new' } }
    )
    act(() => champ.focus())
    expect(result.current).toBe(true)
    // Le champ disparaît avec la page, sans événement « focusout » (Firefox).
    champ.remove()
    rerender({ page: '/pooling/my' })
    expect(result.current).toBe(false)
  })

  it('ne masque rien avec une souris', () => {
    tactile(false)
    const { result } = renderHook(() => useClavierOuvert())
    act(() => champ.focus())
    expect(result.current).toBe(false)
  })
})

describe('CREATION_PAR_DEFAUT', () => {
  it('envoie les deux champs que l’API exige à la création', () => {
    expect(CREATION_PAR_DEFAUT).toEqual({
      listingType: 'share',
      showcase: false,
    })
  })
})
