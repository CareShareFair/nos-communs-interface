import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useNewSearchFeatureState } from '@/hooks/featureFlags/useNewSearchFeature'

import {
  CLE_ESSAI_RECHERCHE,
  essaiNouvelleRecherche,
} from './essaiNouvelleRecherche'

vi.mock('posthog-js/react', () => ({
  useFeatureFlagEnabled: () => undefined,
  usePostHog: () => undefined,
}))
vi.mock('@/config/posthog', () => ({ isPostHogEnabled: false }))

const ouvrir = (search: string) =>
  window.history.replaceState(null, '', `/pooling${search}`)

afterEach(() => {
  window.localStorage.clear()
  ouvrir('')
})

describe('essai de la nouvelle recherche', () => {
  it('est éteint par défaut', () => {
    expect(essaiNouvelleRecherche()).toBe(false)
  })
  it('s’active avec ?essai-recherche=1 et le garde', () => {
    ouvrir('?essai-recherche=1')
    expect(essaiNouvelleRecherche()).toBe(true)
    expect(window.location.search).toBe('')
    ouvrir('')
    expect(essaiNouvelleRecherche()).toBe(true)
    expect(window.localStorage.getItem(CLE_ESSAI_RECHERCHE)).toBe('1')
  })
  it('s’arrête avec ?essai-recherche=0', () => {
    window.localStorage.setItem(CLE_ESSAI_RECHERCHE, '1')
    ouvrir('?essai-recherche=0')
    expect(essaiNouvelleRecherche()).toBe(false)
  })
  it('allume la nouvelle recherche dans ce navigateur, sans PostHog', () => {
    window.localStorage.setItem(CLE_ESSAI_RECHERCHE, '1')
    const { result } = renderHook(() => useNewSearchFeatureState())
    expect(result.current).toBe(true)
  })
  it('répond dès le premier affichage, sans écran de chargement en plus', () => {
    const vus: Array<boolean | undefined> = []
    renderHook(() => {
      const valeur = useNewSearchFeatureState()
      vus.push(valeur)
      return valeur
    })
    expect(vus[0]).toBe(false)
  })
  it('laisse la recherche habituelle sinon', () => {
    const { result } = renderHook(() => useNewSearchFeatureState())
    expect(result.current).toBe(false)
  })
})
