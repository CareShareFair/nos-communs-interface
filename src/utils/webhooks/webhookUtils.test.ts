import { describe, expect, it } from 'vitest'

import { looksLikeJson, tokenizeJson } from './jsonTokens'
import {
  buildCurlCommand,
  type CatalogueEntry,
  DELIVERY_STATUS_FILTER_WIRE,
  deliveryStatusKey,
  endpointHealth,
  formatDuration,
  formatLastDelivery,
  groupCatalogue,
  httpStatusTone,
  isValidWebhookUrl,
  normalizeWebhookUrl,
  toggleEvent,
} from './webhookUtils'

const entry = (
  value: string,
  category: string,
  categoryLabel: string
): CatalogueEntry => ({ value, label: value, category, categoryLabel })

describe('groupCatalogue', () => {
  it('groups by category while preserving the order the API sent', () => {
    const groups = groupCatalogue([
      entry('user.registered', 'accounts', 'Comptes'),
      entry('material.created', 'activity', 'Activité'),
      entry('user.logged_in', 'accounts', 'Comptes'),
    ])

    expect(groups.map((group) => group.category)).toEqual([
      'accounts',
      'activity',
    ])
    expect(groups[0].entries.map((e) => e.value)).toEqual([
      'user.registered',
      'user.logged_in',
    ])
  })

  it('returns nothing for an empty catalogue', () => {
    expect(groupCatalogue([])).toEqual([])
  })
})

describe('toggleEvent', () => {
  it('adds a missing event and removes a present one, without mutating', () => {
    const selected = ['user.registered']

    expect(toggleEvent(selected, 'booking.created')).toEqual([
      'user.registered',
      'booking.created',
    ])
    expect(toggleEvent(selected, 'user.registered')).toEqual([])
    expect(selected).toEqual(['user.registered'])
  })
})

describe('isValidWebhookUrl', () => {
  it('accepts https and refuses everything else', () => {
    expect(isValidWebhookUrl('https://beffroi.communo.app/api/webhooks')).toBe(
      true
    )
    // http is refused on purpose: the payload carries names and email addresses.
    expect(isValidWebhookUrl('http://beffroi.communo.app')).toBe(false)
    expect(isValidWebhookUrl('pas-une-url')).toBe(false)
    expect(isValidWebhookUrl('')).toBe(false)
    expect(isValidWebhookUrl('https://a')).toBe(false)
  })

  it('tolerates surrounding whitespace, as a paste would leave', () => {
    expect(isValidWebhookUrl('  https://beffroi.communo.app  ')).toBe(true)
  })

  it('accepts an uppercase scheme, which a paste can easily carry', () => {
    // `startsWith('https://')` rejected this while telling the operator it was not a valid
    // https URL — which it plainly is.
    expect(isValidWebhookUrl('HTTPS://beffroi.communo.app/hook')).toBe(true)
    expect(isValidWebhookUrl('HttPs://beffroi.communo.app/hook')).toBe(true)
  })

  it('refuses a host with no dot, so `localhost` cannot slip through', () => {
    expect(isValidWebhookUrl('https://localhost:9099/hook')).toBe(false)
  })
})

describe('formatLastDelivery', () => {
  it('says so when nothing was ever delivered', () => {
    expect(formatLastDelivery(null, 'fr-FR', 'jamais')).toBe('jamais')
    expect(formatLastDelivery(undefined, 'fr-FR', 'jamais')).toBe('jamais')
    expect(formatLastDelivery('pas-une-date', 'fr-FR', 'jamais')).toBe('jamais')
  })

  it('formats a real date in the current locale', () => {
    const formatted = formatLastDelivery(
      '2026-08-11T18:02:27+00:00',
      'fr-FR',
      'jamais'
    )

    expect(formatted).not.toBe('jamais')
    expect(formatted).toContain('2026')
  })
})

describe('endpointHealth', () => {
  it('tells a paused endpoint from a broken one', () => {
    // Collapsing these two into "off" would hide that something actually broke.
    expect(
      endpointHealth({
        enabled: false,
        consecutiveFailures: 0,
        lastDeliveryAt: null,
      })
    ).toBe('disabled')
    expect(
      endpointHealth({
        enabled: true,
        consecutiveFailures: 3,
        lastDeliveryAt: '2026-08-11T18:00:00+00:00',
      })
    ).toBe('failing')
  })

  it('distinguishes never-used from working', () => {
    expect(
      endpointHealth({
        enabled: true,
        consecutiveFailures: 0,
        lastDeliveryAt: null,
      })
    ).toBe('idle')
    expect(
      endpointHealth({
        enabled: true,
        consecutiveFailures: 0,
        lastDeliveryAt: '2026-08-11T18:00:00+00:00',
      })
    ).toBe('healthy')
  })
})

describe('formatDuration', () => {
  it('prints milliseconds below a second and seconds above', () => {
    expect(formatDuration(184, 'fr')).toBe('184 ms')
    expect(formatDuration(2041, 'fr')).toBe('2 s')
    expect(formatDuration(null, 'fr')).toBe('—')
  })
})

describe('httpStatusTone', () => {
  it('colors 2xx green, 4xx orange, 5xx and transport failures red', () => {
    expect(httpStatusTone(200)).toBe('green')
    expect(httpStatusTone(408)).toBe('orange')
    expect(httpStatusTone(500)).toBe('red')
    expect(httpStatusTone(null)).toBe('red')
  })

  it('treats a redirect as a failure — the sender never follows one', () => {
    expect(httpStatusTone(301)).toBe('red')
  })
})

describe('deliveryStatusKey', () => {
  it('reads the GraphQL case name into the lowercase key used across the UI', () => {
    expect(deliveryStatusKey('Success')).toBe('success')
    expect(deliveryStatusKey('Failed')).toBe('failed')
    expect(deliveryStatusKey('Pending')).toBe('pending')
  })

  it('returns undefined for an unrecognized status instead of guessing', () => {
    expect(deliveryStatusKey('Retrying')).toBeUndefined()
  })
})

describe('DELIVERY_STATUS_FILTER_WIRE', () => {
  it('carries the backend backing values, not the GraphQL case names', () => {
    expect(DELIVERY_STATUS_FILTER_WIRE.success).toBe('success')
    expect(DELIVERY_STATUS_FILTER_WIRE.failed).toBe('failed')
  })
})

describe('buildCurlCommand', () => {
  it('never embeds a secret — the signature is a placeholder to substitute', () => {
    const command = buildCurlCommand(
      'https://hooks.example/prod',
      'booking.created',
      '{"test":true}'
    )

    expect(command).toContain('$COMMUNO_WEBHOOK_SIGNATURE')
    expect(command).toContain('Webhook-Event: booking.created')
    expect(command).not.toContain('whsec_')
  })

  it('escapes single quotes so a crafted payload cannot break out of the shell string', () => {
    const command = buildCurlCommand(
      'https://hooks.example/prod',
      'webhook.test',
      `{"name":"l'atelier"}`
    )

    expect(command).toContain(`l'\\''atelier`)
  })
})

describe('tokenizeJson', () => {
  it('tells keys, strings, numbers and literals apart', () => {
    const tokens = tokenizeJson(
      '{"name": "vega", "count": 3, "ok": true, "gone": null}'
    )
    const byType = (type: string) =>
      tokens.filter((token) => token.type === type).map((token) => token.text)

    expect(byType('key')).toEqual(['"name"', '"count"', '"ok"', '"gone"'])
    expect(byType('string')).toEqual(['"vega"'])
    expect(byType('number')).toEqual(['3'])
    expect(byType('literal')).toEqual(['true', 'null'])
  })

  it('reassembles to the exact input, escapes and accents included', () => {
    const source =
      '{\n  "note": "l\'\\"atelier\\" — éléphant 🐘",\n  "n": -1.5e3\n}'
    const tokens = tokenizeJson(source)

    expect(tokens.map((token) => token.text).join('')).toBe(source)
  })

  it('degrades to plain text on non-JSON bodies', () => {
    expect(looksLikeJson('<!doctype html><html>…')).toBe(false)
    expect(looksLikeJson('{"a":1}')).toBe(true)
  })
})

describe('normalizeWebhookUrl', () => {
  it('prepends https:// when no protocol was typed', () => {
    expect(normalizeWebhookUrl('hooks.example.org/communo')).toBe(
      'https://hooks.example.org/communo'
    )
    expect(normalizeWebhookUrl('  hooks.example.org ')).toBe(
      'https://hooks.example.org'
    )
  })

  it('keeps an explicit scheme as typed — http must stay visible to be refused', () => {
    expect(normalizeWebhookUrl('https://hooks.example.org')).toBe(
      'https://hooks.example.org'
    )
    expect(normalizeWebhookUrl('http://hooks.example.org')).toBe(
      'http://hooks.example.org'
    )
  })

  it('leaves the empty string alone', () => {
    expect(normalizeWebhookUrl('   ')).toBe('')
  })
})
