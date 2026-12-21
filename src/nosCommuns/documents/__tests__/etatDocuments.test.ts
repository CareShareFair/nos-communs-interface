import { describe, expect, it } from 'vitest'

import { codeErreur, lireEtatDocuments, phraseExigence } from '../etatDocuments'

describe('lireEtatDocuments', () => {
  it('lit l’état envoyé par l’API', () => {
    const etat = lireEtatDocuments(
      JSON.stringify({ viewer: { side: 'borrower' }, kind: 'pret', contract: null })
    )
    expect(etat?.viewer.side).toBe('borrower')
  })

  it('ignore un état vide ou illisible', () => {
    expect(lireEtatDocuments(null)).toBeNull()
    expect(lireEtatDocuments('')).toBeNull()
    expect(lireEtatDocuments('{pas du json')).toBeNull()
    expect(lireEtatDocuments('{"kind":"pret"}')).toBeNull()
  })
})

describe('phraseExigence', () => {
  it('nomme le niveau qui rend le document obligatoire', () => {
    expect(
      phraseExigence({ required: true, level: 'community', name: 'Les Lilas' }, 'contrat')
    ).toEqual({ cle: 'nosCommuns.documents.exigence.contrat.community', nom: 'Les Lilas' })
  })

  it('ne dit rien quand le document est facultatif', () => {
    expect(
      phraseExigence({ required: false, level: null, name: null }, 'recapitulatif')
    ).toBeNull()
  })
})

describe('codeErreur', () => {
  it('retrouve un code connu dans le message de l’API', () => {
    expect(codeErreur(new Error('SIGNATURE_CODE_INVALID'))).toBe('SIGNATURE_CODE_INVALID')
    expect(codeErreur({ message: 'x BOOKING_DOCUMENT_ADDRESS_MISSING_SELF y' })).toBe(
      'BOOKING_DOCUMENT_ADDRESS_MISSING_SELF'
    )
  })

  it('ne montre jamais un message technique inconnu', () => {
    expect(codeErreur(new Error('SQLSTATE[23505] duplicate'))).toBe('autre')
    expect(codeErreur(null)).toBe('autre')
  })
})
