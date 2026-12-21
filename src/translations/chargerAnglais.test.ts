import { describe, expect, it } from 'vitest'

import i18n, { chargerAnglais } from '@/translations'

describe('anglais chargé à la demande (Nos Communs, lot C1)', () => {
  it('le français est là dès le départ, l’anglais après chargement', async () => {
    expect(i18n.hasResourceBundle('fr', 'translation')).toBe(true)
    await chargerAnglais()
    expect(i18n.hasResourceBundle('en', 'translation')).toBe(true)
    expect(i18n.hasResourceBundle('en', 'admin')).toBe(true)
    expect(i18n.getFixedT('en')('nosCommuns.demandeEnvoyee.fermer')).toBe(
      'Close'
    )
  })
})
