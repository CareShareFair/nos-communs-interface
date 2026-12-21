import { describe, expect, it } from 'vitest'

import {
  BookingContractTemplateSource,
  BookingDocumentMode,
  CirclePermissionType,
} from '@/graphql/api/generated'

import {
  initialSignatories,
  toBookingDocumentSettingsInput,
} from '../bookingDocumentSettingsInput'
import type { BookingDocumentSettingsFormData } from '../useBookingDocumentSettingsForm'

const base: BookingDocumentSettingsFormData = {
  bookingDocumentMode: BookingDocumentMode.ContractRequired,
  contractTemplateSource: BookingContractTemplateSource.Network,
  contractTemplateNetwork: '/networks/vega',
  contractTemplate: null,
  signatories: [],
}

const context = {
  ownTemplateIds: ['/contract_templates/own-1', '/contract_templates/own-2'],
  networkTemplateIds: ['/contract_templates/net-1'],
  candidateIds: new Set([
    '/circle_memberships/leny',
    '/circle_memberships/cyril',
  ]),
  templatesEnabled: true,
}

describe('toBookingDocumentSettingsInput', () => {
  it('saves the own template the custom panel shows when none was picked yet', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        contractTemplateSource: BookingContractTemplateSource.Custom,
        contractTemplate: '/contract_templates/net-1',
      },
      context
    )
    expect(input.contractTemplate).toBe('/contract_templates/own-1')
    expect(input.contractTemplateNetwork).toBeNull()
  })

  it('keeps a picked own template', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        contractTemplateSource: BookingContractTemplateSource.Custom,
        contractTemplate: '/contract_templates/own-2',
      },
      context
    )
    expect(input.contractTemplate).toBe('/contract_templates/own-2')
  })

  it('follows the network default when the kept template is not one of the network', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      { ...base, contractTemplate: '/contract_templates/own-1' },
      context
    )
    expect(input.contractTemplate).toBeNull()
    expect(input.contractTemplateNetwork).toBe('/networks/vega')
  })

  it('sends no template for the Communo standard', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        contractTemplateSource: BookingContractTemplateSource.PlatformStandard,
        contractTemplate: '/contract_templates/net-1',
      },
      context
    )
    expect(input.contractTemplate).toBeNull()
    expect(input.contractTemplateNetwork).toBeNull()
  })

  it('sends neither a template nor a network for an external file', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        contractTemplateSource: BookingContractTemplateSource.External,
        contractTemplate: '/contract_templates/own-1',
      },
      context
    )
    expect(input.contractTemplateSource).toBe(
      BookingContractTemplateSource.External
    )
    expect(input.contractTemplate).toBeNull()
    expect(input.contractTemplateNetwork).toBeNull()
  })

  it('keeps the signatories of an external file community', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        contractTemplateSource: BookingContractTemplateSource.External,
        signatories: [
          { membership: '/circle_memberships/leny', functionLabel: '' },
          {
            membership: '/circle_memberships/cyril',
            functionLabel: 'Trésorier',
          },
        ],
      },
      context
    )
    expect(input.signatories).toEqual([
      { membership: '/circle_memberships/leny', functionLabel: null },
      { membership: '/circle_memberships/cyril', functionLabel: 'Trésorier' },
    ])
    expect(input.bookingDocumentMode).toBe(BookingDocumentMode.ContractRequired)
  })

  it('drops signatories who are no longer an active owner or administrator', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        signatories: [
          {
            membership: '/circle_memberships/leny',
            functionLabel: ' Président ',
          },
          { membership: '/circle_memberships/demoted', functionLabel: '' },
        ],
      },
      context
    )
    expect(input.signatories).toEqual([
      { membership: '/circle_memberships/leny', functionLabel: 'Président' },
    ])
  })

  it('keeps every signatory while the candidates are still loading', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        signatories: [
          { membership: '/circle_memberships/demoted', functionLabel: '' },
        ],
      },
      { ...context, candidateIds: null }
    )
    expect(input.signatories).toEqual([
      { membership: '/circle_memberships/demoted', functionLabel: null },
    ])
  })

  it('asks for a signed contract as soon as someone signs for the community', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        bookingDocumentMode: BookingDocumentMode.ReportRequired,
        signatories: [
          { membership: '/circle_memberships/leny', functionLabel: '' },
        ],
      },
      context
    )
    expect(input.bookingDocumentMode).toBe(BookingDocumentMode.ContractRequired)
  })

  it('produces an unsigned report when nobody signs for the community', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      { ...base, signatories: [] },
      context
    )
    expect(input.bookingDocumentMode).toBe(BookingDocumentMode.ReportRequired)
    expect(input.signatories).toEqual([])
    expect(input).not.toHaveProperty('contractSignatureRule')
  })

  it('only saves the document kind while the templates rollout is off', () => {
    const input = toBookingDocumentSettingsInput(
      '/circles/c',
      {
        ...base,
        bookingDocumentMode: BookingDocumentMode.ReportRequired,
        signatories: [
          { membership: '/circle_memberships/leny', functionLabel: '' },
        ],
      },
      { ...context, templatesEnabled: false }
    )
    expect(input).toEqual({
      id: '/circles/c',
      bookingDocumentMode: BookingDocumentMode.ReportRequired,
    })
  })
})

describe('initialSignatories', () => {
  const owner = {
    membershipId: '/circle_memberships/leny',
    name: 'Leny',
    email: 'l@x',
    avatarUrl: null,
    permission: CirclePermissionType.Owner,
    communityRole: 'Fondateur',
  }
  const admin = {
    ...owner,
    membershipId: '/circle_memberships/cyril',
    permission: CirclePermissionType.Administrator,
    communityRole: null,
  }

  it('shows the owner as the signatory of a contract community that never chose one', () => {
    expect(
      initialSignatories(
        BookingDocumentMode.ContractRequired,
        [],
        [admin, owner]
      )
    ).toEqual([
      { membership: '/circle_memberships/leny', functionLabel: 'Fondateur' },
    ])
  })

  it('keeps the chosen signatories of a contract community', () => {
    const chosen = [
      { membership: '/circle_memberships/cyril', functionLabel: 'Trésorier' },
    ]
    expect(
      initialSignatories(BookingDocumentMode.ContractRequired, chosen, [
        admin,
        owner,
      ])
    ).toEqual(chosen)
  })

  it('shows nobody for a community producing reports', () => {
    expect(
      initialSignatories(
        BookingDocumentMode.ReportRequired,
        [{ membership: '/circle_memberships/cyril', functionLabel: '' }],
        [admin, owner]
      )
    ).toEqual([])
  })
})
