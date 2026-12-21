import { describe, expect, it } from 'vitest'

import {
  CirclePermissionType,
  ContractSignatureStatus,
} from '@/graphql/api/generated'

import {
  borrowerDisplayName,
  defaultSignatoryId,
  isReportMode,
  isUploadSettled,
  remainingZoneIds,
  sortedSignatories,
  zonesPdfSource,
} from '../uploadDialogUtils'

const edge = (id: string, position: number, displayName = id) => ({
  node: { id, position, displayName },
})

describe('sortedSignatories', () => {
  it('drops empty edges and orders by position', () => {
    expect(
      sortedSignatories({
        edges: [
          edge('/s/2', 1),
          undefined,
          { node: undefined },
          edge('/s/1', 0),
        ],
      }).map((s) => s.id)
    ).toEqual(['/s/1', '/s/2'])
    expect(sortedSignatories(undefined)).toEqual([])
  })

  it('keeps only the signatories the API still accepts', () => {
    const member = (
      id: string,
      status: string,
      permission: CirclePermissionType
    ) => ({
      node: {
        id,
        position: 0,
        displayName: id,
        membership: { status, permission },
      },
    })

    expect(
      sortedSignatories({
        edges: [
          member('/s/owner', 'ok', CirclePermissionType.Owner),
          member('/s/admin', 'ok', CirclePermissionType.Administrator),
          member('/s/demoted', 'ok', CirclePermissionType.Member),
          member('/s/left', 'left', CirclePermissionType.Administrator),
        ],
      }).map((s) => s.id)
    ).toEqual(['/s/owner', '/s/admin'])
  })
})

describe('defaultSignatoryId', () => {
  it('is the lowest position, null without signatory', () => {
    expect(defaultSignatoryId([])).toBe(null)
    expect(
      defaultSignatoryId(
        sortedSignatories({ edges: [edge('/s/b', 3), edge('/s/a', 1)] })
      )
    ).toBe('/s/a')
  })
})

describe('isReportMode', () => {
  const { NotRequired, Pending } = ContractSignatureStatus

  it('reads the term while the contract row does not exist yet', () => {
    expect(
      isReportMode({
        contractSignatureStatus: NotRequired,
        effectiveDocumentTerm: 'Convention',
        contract: null,
      })
    ).toBe(false)
    expect(
      isReportMode({
        contractSignatureStatus: NotRequired,
        effectiveDocumentTerm: null,
        contract: null,
      })
    ).toBe(true)
  })

  it('reads the signature status once the contract row exists', () => {
    const contract = { id: '/c/1' }
    expect(
      isReportMode({
        contractSignatureStatus: NotRequired,
        effectiveDocumentTerm: 'Contrat',
        contract,
      })
    ).toBe(true)
    expect(
      isReportMode({
        contractSignatureStatus: Pending,
        effectiveDocumentTerm: null,
        contract,
      })
    ).toBe(false)
  })
})

describe('isUploadSettled', () => {
  it('ends the dialog for a report or a document signed on both sides', () => {
    expect(isUploadSettled({ isReport: true })).toBe(true)
    expect(
      isUploadSettled({ ownerAlreadySigned: true, borrowerAlreadySigned: true })
    ).toBe(true)
    expect(
      isUploadSettled({
        ownerAlreadySigned: true,
        borrowerAlreadySigned: false,
      })
    ).toBe(false)
    expect(isUploadSettled(null)).toBe(false)
  })
})

describe('remainingZoneIds', () => {
  it('asks for the zones of the sides still to sign', () => {
    expect(remainingZoneIds({})).toEqual([
      'owner:0:text',
      'owner:0:signature',
      'borrower:text',
      'borrower:signature',
    ])
    expect(remainingZoneIds({ ownerAlreadySigned: true })).toEqual([
      'borrower:text',
      'borrower:signature',
    ])
    expect(remainingZoneIds({ borrowerAlreadySigned: true })).toEqual([
      'owner:0:text',
      'owner:0:signature',
    ])
  })
})

describe('zonesPdfSource', () => {
  const pdf = new File(['%PDF'], 'c.pdf', { type: 'application/pdf' })
  const docx = new File(['PK'], 'c.docx', {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
  const stored = { pdfDocument: { id: '/d/1', contentUrl: 'https://s3/c.pdf' } }

  it('renders a dropped PDF from its own bytes', () => {
    expect(zonesPdfSource(pdf, stored)).toBe(pdf)
  })

  it('falls back on the stored PDF for a converted Word file or a reopening', () => {
    expect(zonesPdfSource(docx, stored)).toBe('https://s3/c.pdf')
    expect(zonesPdfSource(null, stored)).toBe('https://s3/c.pdf')
    expect(zonesPdfSource(null, {})).toBe(null)
  })
})

describe('borrowerDisplayName', () => {
  it('prefers the contract signatory, then the borrowing community, then the user', () => {
    expect(
      borrowerDisplayName(
        { borrowerSignatoryName: 'Marion Leroy' },
        { circle: { name: 'Gétigné' }, user: { fullname: 'Marion' } }
      )
    ).toBe('Marion Leroy')
    expect(
      borrowerDisplayName(
        {},
        { circle: { name: 'Gétigné' }, user: { fullname: 'Marion' } }
      )
    ).toBe('Gétigné')
    expect(borrowerDisplayName(null, { user: { fullname: 'Marion' } })).toBe(
      'Marion'
    )
  })
})
