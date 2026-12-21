import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearRegistrationIntent,
  intentToProfileKey,
  isGuidedOrganizationIntent,
  isNetworkIntent,
  parseRegistrationIntent,
  readRegistrationIntent,
  saveRegistrationIntent,
} from './registrationIntent'

describe('registrationIntent', () => {
  beforeEach(() => {
    clearRegistrationIntent()
  })

  it('parses valid intents case-insensitively and rejects unknown values', () => {
    expect(parseRegistrationIntent('network')).toBe('network')
    expect(parseRegistrationIntent('SIGNATURE')).toBe('signature')
    expect(parseRegistrationIntent(' community ')).toBe('community')
    expect(parseRegistrationIntent('member')).toBe('member')
    expect(parseRegistrationIntent('invalid')).toBeNull()
    expect(parseRegistrationIntent(null)).toBeNull()
    expect(parseRegistrationIntent(undefined)).toBeNull()
  })

  it('classifies network and guided organization intents', () => {
    expect(isNetworkIntent('network')).toBe(true)
    expect(isNetworkIntent('signature')).toBe(true)
    expect(isNetworkIntent('community')).toBe(false)
    expect(isNetworkIntent('member')).toBe(false)

    expect(isGuidedOrganizationIntent('network')).toBe(true)
    expect(isGuidedOrganizationIntent('signature')).toBe(true)
    expect(isGuidedOrganizationIntent('community')).toBe(true)
    expect(isGuidedOrganizationIntent('member')).toBe(false)
    expect(isGuidedOrganizationIntent(null)).toBe(false)
  })

  it('maps intents to profile onboarding keys', () => {
    expect(intentToProfileKey('network')).toBe('federator')
    expect(intentToProfileKey('signature')).toBe('federator')
    expect(intentToProfileKey('community')).toBe('animator')
    expect(intentToProfileKey('member')).toBe('member')
  })

  it('persists and clears registration intent in sessionStorage', () => {
    expect(readRegistrationIntent()).toBeNull()
    saveRegistrationIntent('signature')
    expect(readRegistrationIntent()).toBe('signature')
    clearRegistrationIntent()
    expect(readRegistrationIntent()).toBeNull()
  })
})
