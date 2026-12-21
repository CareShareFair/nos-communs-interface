import { beforeEach, describe, expect, it } from 'vitest'

import { useMyMaterialsStore } from './myMaterialsStore'

/*
 * Nos Communs (14 décembre 2026), lot B : « Mon matériel » montre par défaut les brouillons et
 * les objets en pause ; l'ancien réglage enregistré (« publiés seulement ») est remis une fois
 * à ce défaut.
 */
describe('myMaterialsStore (Nos Communs)', () => {
  beforeEach(() => {
    useMyMaterialsStore.getState().resetFilters()
  })

  it('affiche tous les objets par défaut, brouillons compris', () => {
    const etat = useMyMaterialsStore.getState()
    expect(etat.showPausedMaterials).toBe(true)
    expect(etat.filters.statusesList).toEqual(['draft', 'paused', 'published'])
  })

  it('garde le filtre « publiés seulement » quand on le choisit', () => {
    useMyMaterialsStore.getState().setShowPausedMaterials(false)
    expect(useMyMaterialsStore.getState().filters.statusesList).toEqual([
      'published',
    ])
  })

  it('remet une fois au nouveau défaut le réglage enregistré avant', async () => {
    window.localStorage.setItem(
      'my-materials-storage',
      JSON.stringify({
        state: {
          showPausedMaterials: false,
          filters: { statusesList: ['published'], searchTerms: 'perceuse' },
        },
        version: 0,
      })
    )
    await useMyMaterialsStore.persist.rehydrate()
    const etat = useMyMaterialsStore.getState()
    expect(etat.showPausedMaterials).toBe(true)
    expect(etat.filters.statusesList).toEqual(['draft', 'paused', 'published'])
    expect(etat.filters.searchTerms).toBe('perceuse')
  })
})
