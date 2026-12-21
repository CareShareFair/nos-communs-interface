import { describe, expect, it } from 'vitest'

import { BookingContractTemplateSource } from '@/graphql/api/generated'

import type { BookingForDocuments } from '../../types'
import {
  deriveExternalDocumentState,
  deriveExternalPhase,
} from '../externalDocumentState'

type Contract = NonNullable<BookingForDocuments['contract']>

const PDF = { id: '/documents/d1', contentUrl: 'https://s3/original.pdf' }
const SIGNED = { id: '/documents/d2', contentUrl: 'https://s3/signed.pdf' }

const awaitingUpload: Partial<Contract> = {
  generationStatus: 'awaiting_upload',
  documentSource: BookingContractTemplateSource.External,
}

const uploaded: Partial<Contract> = {
  generationStatus: 'ready',
  documentSource: BookingContractTemplateSource.External,
  pdfDocument: PDF,
  isReport: false,
  sentForSignature: false,
  ownerAlreadySigned: false,
  borrowerAlreadySigned: false,
}

const booking = (
  contract: Partial<Contract> | undefined,
  status = 'confirmed'
) =>
  ({
    id: '/material_bookings/b1',
    status,
    contract: contract
      ? ({ id: '/material_booking_contracts/c1', ...contract } as Contract)
      : undefined,
  }) as unknown as BookingForDocuments

describe('deriveExternalPhase', () => {
  it.each(['confirmed', 'returned', 'closed'])(
    'is awaitingUpload while the contract waits for its file (%s)',
    (status) => {
      expect(deriveExternalPhase(booking(awaitingUpload, status), true)).toBe(
        'awaitingUpload'
      )
    }
  )

  it('is null for an accessory child booking, which has no contract', () => {
    expect(deriveExternalPhase(booking(undefined), true)).toBeNull()
  })

  it('is null while the feature flag is off', () => {
    expect(deriveExternalPhase(booking(awaitingUpload), false)).toBeNull()
    expect(deriveExternalPhase(booking(uploaded), false)).toBeNull()
  })

  it('is zonesPending once the file is uploaded and not sent', () => {
    expect(deriveExternalPhase(booking(uploaded), true)).toBe('zonesPending')
  })

  it('is zonesPending when only one side signed on paper', () => {
    expect(
      deriveExternalPhase(
        booking({ ...uploaded, ownerAlreadySigned: true }),
        true
      )
    ).toBe('zonesPending')
  })

  it.each([
    ['a report', { isReport: true }],
    ['a document sent for signature', { sentForSignature: true }],
    [
      'a document both sides signed on paper',
      {
        ownerAlreadySigned: true,
        borrowerAlreadySigned: true,
        signedPdfDocument: SIGNED,
      },
    ],
  ])('leaves %s to the existing panel', (_label, overrides) => {
    expect(
      deriveExternalPhase(booking({ ...uploaded, ...overrides }), true)
    ).toBeNull()
  })

  it('ignores generated contracts', () => {
    expect(
      deriveExternalPhase(
        booking({
          ...uploaded,
          documentSource: BookingContractTemplateSource.PlatformStandard,
        }),
        true
      )
    ).toBeNull()
  })
})

describe('deriveExternalDocumentState', () => {
  describe('canUpload', () => {
    it.each([
      ['confirmed', true],
      ['returned', true],
      ['closed', false],
    ])('owner on a %s booking → %s', (status, expected) => {
      expect(
        deriveExternalDocumentState(booking(awaitingUpload, status), true, true)
          .canUpload
      ).toBe(expected)
    })

    it('is never offered to the borrower', () => {
      expect(
        deriveExternalDocumentState(booking(awaitingUpload), false, true)
          .canUpload
      ).toBe(false)
    })

    it('is off with the flag', () => {
      expect(
        deriveExternalDocumentState(booking(awaitingUpload), true, false)
          .canUpload
      ).toBe(false)
    })
  })

  describe('canReplace', () => {
    it('lets the owner replace an uploaded document', () => {
      expect(
        deriveExternalDocumentState(booking(uploaded), true, true).canReplace
      ).toBe(true)
    })

    it('lets the owner replace a document archived as signed on paper', () => {
      const archived = {
        ...uploaded,
        ownerAlreadySigned: true,
        borrowerAlreadySigned: true,
        signedPdfDocument: SIGNED,
      }
      expect(
        deriveExternalDocumentState(booking(archived), true, true).canReplace
      ).toBe(true)
    })

    it('refuses once the provider sealed the document', () => {
      const sealed = {
        ...uploaded,
        sentForSignature: true,
        signedPdfDocument: SIGNED,
      }
      expect(
        deriveExternalDocumentState(booking(sealed), true, true).canReplace
      ).toBe(false)
    })

    it('refuses once every side signed at the provider, before the sealed copy arrives', () => {
      const signedByAll = {
        ...uploaded,
        sentForSignature: true,
        ownerSignedAt: '2026-11-01T10:00:00+00:00',
        borrowerSignedAt: '2026-11-01T11:00:00+00:00',
      }
      const state = deriveExternalDocumentState(
        booking(signedByAll),
        true,
        true
      )
      expect(state.canReplace).toBe(false)
      expect(state.replaceLocked).toBe(true)
    })

    it('still allows it while the signatures are under way', () => {
      const sent = { ...uploaded, sentForSignature: true }
      expect(
        deriveExternalDocumentState(booking(sent), true, true).canReplace
      ).toBe(true)
    })

    it.each([
      ['the borrower', false, 'confirmed'],
      ['a closed booking', true, 'closed'],
    ])('is refused to %s', (_label, isOwner, status) => {
      expect(
        deriveExternalDocumentState(booking(uploaded, status), isOwner, true)
          .canReplace
      ).toBe(false)
    })

    it('has nothing to replace before the upload', () => {
      expect(
        deriveExternalDocumentState(booking(awaitingUpload), true, true)
          .canReplace
      ).toBe(false)
    })
  })

  describe('replaceLocked', () => {
    const sealed = {
      ...uploaded,
      sentForSignature: true,
      signedPdfDocument: SIGNED,
    }

    it('shows the owner why a sealed document cannot be replaced', () => {
      expect(
        deriveExternalDocumentState(booking(sealed), true, true).replaceLocked
      ).toBe(true)
    })

    it.each([
      ['a replaceable document', uploaded, true, true],
      ['the borrower', sealed, false, true],
      ['the flag off', sealed, true, false],
    ])('stays off for %s', (_label, contract, isOwner, flagOn) => {
      expect(
        deriveExternalDocumentState(booking(contract), isOwner, flagOn)
          .replaceLocked
      ).toBe(false)
    })
  })

  describe('canReplaceZones', () => {
    it('is offered while the document waits for its zones', () => {
      expect(
        deriveExternalDocumentState(booking(uploaded), true, true)
          .canReplaceZones
      ).toBe(true)
    })

    it.each([
      ['sent', { sentForSignature: true }],
      ['a report', { isReport: true }],
      [
        'signed by both on paper',
        { ownerAlreadySigned: true, borrowerAlreadySigned: true },
      ],
    ])('is refused once %s', (_label, overrides) => {
      expect(
        deriveExternalDocumentState(
          booking({ ...uploaded, ...overrides }),
          true,
          true
        ).canReplaceZones
      ).toBe(false)
    })

    it('is refused to the borrower and on a closed booking', () => {
      expect(
        deriveExternalDocumentState(booking(uploaded), false, true)
          .canReplaceZones
      ).toBe(false)
      expect(
        deriveExternalDocumentState(booking(uploaded, 'closed'), true, true)
          .canReplaceZones
      ).toBe(false)
    })
  })

  describe('termsChanged', () => {
    it('flags an uploaded document whose booking terms moved on', () => {
      const changed = {
        ...uploaded,
        termsChangedAt: '2026-11-01T10:00:00+00:00',
      }
      expect(
        deriveExternalDocumentState(booking(changed), false, true).termsChanged
      ).toBe(true)
    })

    it.each([
      [
        'sealed by the provider',
        { sentForSignature: true, signedPdfDocument: SIGNED },
        'confirmed',
      ],
      ['on a closed booking', {}, 'closed'],
    ])(
      'still flags a document %s, which the owner can no longer replace',
      (_label, overrides, status) => {
        const state = deriveExternalDocumentState(
          booking(
            {
              ...uploaded,
              ...overrides,
              termsChangedAt: '2026-11-01T10:00:00+00:00',
            },
            status
          ),
          true,
          true
        )
        expect(state.termsChanged).toBe(true)
        expect(state.canReplace).toBe(false)
      }
    )

    it('stays quiet otherwise or with the flag off', () => {
      const changed = {
        ...uploaded,
        termsChangedAt: '2026-11-01T10:00:00+00:00',
      }
      expect(
        deriveExternalDocumentState(booking(uploaded), true, true).termsChanged
      ).toBe(false)
      expect(
        deriveExternalDocumentState(booking(changed), true, false).termsChanged
      ).toBe(false)
    })
  })
})
