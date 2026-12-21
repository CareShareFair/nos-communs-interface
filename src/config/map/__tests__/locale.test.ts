import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import en from '@/translations/en/messages.json'
import fr from '@/translations/fr/messages.json'

import { MAPBOX_LOCALE_KEYS, MAPLIBRE_LOCALE_KEYS, mapLocale } from '../locale'

const lookup = (messages: unknown, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === 'object'
          ? (node as Record<string, unknown>)[part]
          : undefined,
      messages
    )

describe('mapLocale', () => {
  it('translates the strings an engine shows, under the keys it knows', () => {
    const t = ((key: string) => `t:${key}`) as unknown as TFunction

    expect(mapLocale(MAPLIBRE_LOCALE_KEYS, t)).toMatchObject({
      'NavigationControl.ZoomIn': 't:layout.map.zoomIn',
      'Map.Title': 't:layout.map.title',
      'CooperativeGesturesHandler.MobileHelpText': 't:layout.map.twoFingers',
    })
    expect(mapLocale(MAPBOX_LOCALE_KEYS, t)).toMatchObject({
      'NavigationControl.ZoomIn': 't:layout.map.zoomIn',
      'TouchPanBlocker.Message': 't:layout.map.twoFingers',
    })
  })

  it.each([
    ['fr', fr],
    ['en', en],
  ])('has every key of every engine in %s', (_, messages) => {
    const keys = { ...MAPLIBRE_LOCALE_KEYS, ...MAPBOX_LOCALE_KEYS }
    for (const key of Object.values(keys)) {
      expect(typeof lookup(messages, key), key).toBe('string')
    }
  })
})
