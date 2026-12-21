import { describe, expect, it } from 'vitest'

import { isPremiumPlanSlug, PlanSlug } from '../plans'

describe('isPremiumPlanSlug', () => {
  it('accepts the paid plans, Réseau upward', () => {
    expect(isPremiumPlanSlug(PlanSlug.Network)).toBe(true)
    expect(isPremiumPlanSlug(PlanSlug.Signature)).toBe(true)
  })

  it('rejects the free Communauté plan', () => {
    expect(isPremiumPlanSlug(PlanSlug.Community)).toBe(false)
  })

  it('rejects a missing plan and the slugs retired by Version20260803120000', () => {
    expect(isPremiumPlanSlug(null)).toBe(false)
    expect(isPremiumPlanSlug(undefined)).toBe(false)
    expect(isPremiumPlanSlug('')).toBe(false)
    expect(isPremiumPlanSlug('classic')).toBe(false)
    expect(isPremiumPlanSlug('pro')).toBe(false)
  })
})
