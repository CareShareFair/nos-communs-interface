import {
  type BookingContract__DocumentFragment,
  BookingContractTemplateSource,
  type BookingExternalDocumentContextQuery,
  CirclePermissionType,
  ContractSignatureStatus,
} from '@/graphql/api/generated'

export const BOOKING_IRI = '/material_bookings/b1'

/** Every field of BookingContract__Document: the cache drops a query missing one. */
export const contractFixture = (
  overrides: Partial<BookingContract__DocumentFragment> = {}
): BookingContract__DocumentFragment => ({
  __typename: 'MaterialBookingContract',
  id: '/material_booking_contracts/c1',
  generationStatus: 'ready',
  generationError: null as unknown as undefined,
  generatedAt: '2026-11-02T10:00:00+00:00',
  documentSource: BookingContractTemplateSource.External,
  pdfDocument: {
    __typename: 'Document',
    id: '/documents/d1',
    contentUrl: 'https://s3/contract.pdf',
    mime: 'application/pdf',
    originalName: 'contract.pdf',
  },
  pdfPageCount: 2,
  signatureProvider: null as unknown as undefined,
  ownerSignedAt: null as unknown as undefined,
  borrowerSignedAt: null as unknown as undefined,
  ownerAlreadySigned: false,
  borrowerAlreadySigned: false,
  sentForSignature: false,
  isReport: false,
  termsChangedAt: null as unknown as undefined,
  signingUrl: null as unknown as undefined,
  signingRole: null as unknown as undefined,
  ownerSignatoryName: 'Cyril Martin',
  ownerSignatoryNames: ['Cyril Martin'],
  documentTerm: 'Convention',
  borrowerSignatoryName: 'Marion Leroy',
  recipientSignatures: [],
  signatureFieldLayout: null,
  suggestedSignatureFieldLayout: null,
  signedPdfDocument: null as unknown as undefined,
  ...overrides,
})

export const signatoryFixture = (
  id: string,
  position: number,
  displayName: string
) => ({
  __typename: 'CircleContractSignatoryEdge' as const,
  node: {
    __typename: 'CircleContractSignatory' as const,
    id,
    position,
    displayName,
    membership: {
      __typename: 'CircleMembership' as const,
      id: `/circle_memberships${id}`,
      status: 'ok',
      permission: CirclePermissionType.Administrator,
    },
  },
})

export const contextFixture = ({
  contract = contractFixture({
    generationStatus: 'awaiting_upload',
    pdfDocument: null as unknown as undefined,
  }),
  contractSignatureStatus = ContractSignatureStatus.Pending,
  effectiveDocumentTerm = 'Convention',
  signatories = [signatoryFixture('/signatories/1', 0, 'Cyril Martin')],
}: {
  contract?: BookingContract__DocumentFragment | null
  contractSignatureStatus?: ContractSignatureStatus
  /** Null for a report: the API names only a contract. */
  effectiveDocumentTerm?: string | null
  signatories?: ReturnType<typeof signatoryFixture>[]
} = {}): BookingExternalDocumentContextQuery => ({
  __typename: 'Query',
  materialBooking: {
    __typename: 'MaterialBooking',
    id: BOOKING_IRI,
    status: 'confirmed',
    documentSource: BookingContractTemplateSource.External,
    contractSignatureStatus,
    effectiveDocumentTerm: effectiveDocumentTerm ?? undefined,
    contract: contract ?? undefined,
    user: { __typename: 'User', id: '/users/marion', fullname: 'Marion Leroy' },
    circle: null as unknown as undefined,
    material: {
      __typename: 'Material',
      id: '/materials/m1',
      mainOwnershipCircle: {
        __typename: 'Circle',
        id: '/circles/getigne',
        name: 'Gétigné Collectif',
        contractSignatories: {
          __typename: 'CircleContractSignatoryCursorConnection',
          edges: signatories,
        },
      },
    },
  },
})

/** The upload mutation's answer: the booking with its new contract. */
export const uploadResult = (contract: BookingContract__DocumentFragment) => ({
  data: {
    uploadBookingContractDocumentMaterialBooking: {
      __typename: 'uploadBookingContractDocumentMaterialBookingPayload',
      materialBooking: {
        __typename: 'MaterialBooking',
        id: BOOKING_IRI,
        contract,
      },
    },
  },
})

export const pdfFile = (name = 'contract.pdf') =>
  new File(['%PDF-1.7'], name, { type: 'application/pdf' })
