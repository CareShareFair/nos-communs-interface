import { describe, expect, it } from 'vitest'

import { buildNotificationLink } from './notificationLink'

describe('buildNotificationLink for a saved search match', () => {
  it('opens the search page path the back built, with the material highlighted', () => {
    expect(
      buildNotificationLink({
        type: 'saved_search_match',
        context: JSON.stringify({
          materialId: '/materials/chaise-pliante',
          materialSlug: 'chaise-pliante',
          alertId: '/material_search_alerts/abc',
          searchUrlQuery: 'q=chaises&for=lvc',
          searchPath:
            '/pooling?q=chaises&for=lvc&sort=newest&highlight=chaise-pliante',
          searchUrl:
            'https://communo.app/pooling?q=chaises&for=lvc&sort=newest&highlight=chaise-pliante',
        }),
      })
    ).toBe('/pooling?q=chaises&for=lvc&sort=newest&highlight=chaise-pliante')
  })

  it('links nowhere when the path is missing or not the search page', () => {
    expect(
      buildNotificationLink({
        type: 'saved_search_match',
        context: { materialId: '/materials/chaise-pliante' },
      })
    ).toBeNull()
    expect(
      buildNotificationLink({
        type: 'saved_search_match',
        context: { searchPath: 'https://evil.example/pooling' },
      })
    ).toBeNull()
  })
})
