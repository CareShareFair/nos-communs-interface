import { describe, expect, it } from 'vitest'

import {
  primaryStatusAction,
  statusActionLabelContext,
} from '@/components/atoms/Button/material/booking/BookingStatusActionButton/bookingStatusActionUtils'
import { ViewMode } from '@/hooks/useViewMode'

import { modeAffiche, passerEnListe } from './affichage'

describe('affichage en liste (Nos Communs, 17 décembre 2026)', () => {
  it('montre toujours la liste sur téléphone, le choix enregistré sur PC', () => {
    expect(modeAffiche(ViewMode.Card, true)).toBe(ViewMode.List)
    expect(modeAffiche(ViewMode.Table, true)).toBe(ViewMode.List)
    expect(modeAffiche(ViewMode.Card, false)).toBe(ViewMode.Card)
    expect(modeAffiche(ViewMode.Table, undefined)).toBe(ViewMode.Table)
  })

  it('passe un réglage enregistré en liste en gardant le reste', () => {
    expect(passerEnListe({ viewMode: 'card', pageSize: 24 })).toEqual({
      viewMode: ViewMode.List,
      pageSize: 24,
    })
    expect(passerEnListe(undefined)).toEqual({ viewMode: ViewMode.List })
  })
})

describe('un seul bouton par ligne de réservation', () => {
  it("garde l'étape suivante (la dernière action)", () => {
    expect(primaryStatusAction(['return', 'close', 'pick_up'])).toEqual([
      'pick_up',
    ])
    expect(primaryStatusAction(['reject', 'confirm'])).toEqual(['confirm'])
    expect(primaryStatusAction(['close'])).toEqual(['close'])
  })

  it('préfère confirmer le retour à clôturer, quel que soit l’ordre de l’API', () => {
    expect(primaryStatusAction(['return', 'close'])).toEqual(['return'])
    expect(primaryStatusAction(['close', 'return'])).toEqual(['return'])
    expect(primaryStatusAction(['return', 'cancel'])).toEqual(['return'])
  })

  it('ne met ni refus ni annulation seuls sur la ligne', () => {
    expect(primaryStatusAction(['cancel'])).toEqual([])
    expect(primaryStatusAction(['reject'])).toEqual([])
    expect(primaryStatusAction([])).toEqual([])
  })
})

describe('« Clôturer » selon le type d’objet', () => {
  it('dit « le prêt », « le don » ou « la vente »', () => {
    expect(statusActionLabelContext('close', 'share')).toBe('close_share')
    expect(statusActionLabelContext('close', 'gift')).toBe('close_gift')
    expect(statusActionLabelContext('close', 'sale')).toBe('close_sale')
    expect(statusActionLabelContext('close', null)).toBe('close')
  })

  it('laisse les autres actions telles quelles', () => {
    expect(statusActionLabelContext('return', 'gift')).toBe('return')
  })
})
