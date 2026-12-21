import { describe, expect, it } from 'vitest'

import {
  canChangeOrganizationKind,
  organizationKindChange,
} from '../networkOrganizationKindView'

describe('canChangeOrganizationKind', () => {
  it('shows the card to whoever the API lets read the territory, i.e. manage the licence', () => {
    expect(
      canChangeOrganizationKind({ billablePopulationStatus: 'missing' })
    ).toBe(true)
    expect(
      canChangeOrganizationKind({ billablePopulationStatus: 'ready' })
    ).toBe(true)
  })

  it('hides it from a reader the field security nulled everything for', () => {
    expect(canChangeOrganizationKind({ billablePopulationStatus: null })).toBe(
      false
    )
    expect(canChangeOrganizationKind({})).toBe(false)
    expect(canChangeOrganizationKind(null)).toBe(false)
  })
})

describe('organizationKindChange', () => {
  it('says nothing for a first choice or no change', () => {
    expect(organizationKindChange(null, 'company')).toBe('none')
    expect(organizationKindChange('company', 'company')).toBe('none')
    expect(organizationKindChange('company', null)).toBe('none')
  })

  it('warns that leaving the local authority removes the territory', () => {
    expect(organizationKindChange('local_authority', 'association')).toBe(
      'territoryRemoved'
    )
    expect(organizationKindChange('local_authority', 'company')).toBe(
      'territoryRemoved'
    )
  })

  it('warns that another kind changes the price', () => {
    expect(organizationKindChange('association', 'company')).toBe(
      'priceChanges'
    )
    expect(organizationKindChange('company', 'local_authority')).toBe(
      'priceChanges'
    )
  })
})
