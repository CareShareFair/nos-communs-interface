import { describe, expect, it } from 'vitest'

import { BookingContractTemplateSource } from '@/graphql/api/generated'

import { deriveBookingDocumentsState } from '../deriveBookingDocumentsState'
import type { BookingForDocuments } from '../types'

type Contract = NonNullable<BookingForDocuments['contract']>

const booking = (
  contract: Partial<Contract> | undefined,
  overrides: Partial<BookingForDocuments> = {}
) =>
  ({
    id: '/material_bookings/b1',
    status: 'confirmed',
    contractSignatureStatus: 'Pending',
    contractSignedUrl: undefined,
    circle: undefined,
    user: undefined,
    contract: contract
      ? ({ id: '/material_booking_contracts/c1', ...contract } as Contract)
      : undefined,
    ...overrides,
  }) as unknown as BookingForDocuments

const external: Partial<Contract> = {
  generationStatus: 'ready',
  documentSource: BookingContractTemplateSource.External,
  pdfDocument: { id: '/documents/d1', contentUrl: 'https://s3/original.pdf' },
  isReport: false,
}

describe('deriveBookingDocumentsState', () => {
  it('never offers a contract action while the external file is missing', () => {
    const derived = deriveBookingDocumentsState(
      booking({
        generationStatus: 'awaiting_upload',
        documentSource: BookingContractTemplateSource.External,
      }),
      true
    )

    expect(derived.hasContractAction).toBe(false)
  })

  it('reads the kind of an external document from the contract, frozen at upload', () => {
    const asReport = booking({ ...external, isReport: true }, {
      contractSignatureStatus: 'Pending',
    } as Partial<BookingForDocuments>)
    const asContract = booking(external, {
      contractSignatureStatus: 'NotRequired',
    } as Partial<BookingForDocuments>)

    expect(deriveBookingDocumentsState(asReport, true).isReportOnly).toBe(true)
    expect(deriveBookingDocumentsState(asContract, true).isReportOnly).toBe(
      false
    )
  })

  it('keeps the live status for a generated contract', () => {
    const derived = deriveBookingDocumentsState(
      booking(
        { ...external, documentSource: BookingContractTemplateSource.Custom },
        {
          contractSignatureStatus: 'NotRequired',
        } as Partial<BookingForDocuments>
      ),
      true
    )

    expect(derived.isReportOnly).toBe(true)
    expect(derived.isExternal).toBe(false)
  })

  it('downloads the archived copy of an external document both sides signed on paper', () => {
    const derived = deriveBookingDocumentsState(
      booking(
        {
          ...external,
          ownerSignedAt: '2026-11-01T10:00:00+00:00',
          borrowerSignedAt: '2026-11-01T10:00:00+00:00',
          signedPdfDocument: {
            id: '/documents/d2',
            contentUrl: 'https://s3/signed.pdf',
          },
        },
        {
          contractSignedUrl: 'https://documenso/stale',
        } as Partial<BookingForDocuments>
      ),
      true
    )

    expect(derived.isExternal).toBe(true)
    expect(derived.fullySigned).toBe(true)
    expect(derived.contractSignedUrl).toBe('https://s3/signed.pdf')
  })
})
