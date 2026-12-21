import {
  type BookingContract__DocumentFragment,
  CirclePermissionType,
  ContractSignatureStatus,
} from '@/graphql/api/generated'

import { requiredZoneIds, type ZoneId } from './signatureZonesUtils'
import type { PdfSource } from './usePdfDocument'

export type Signatory = { id: string; position: number; displayName: string }

type SignatoryNode = Signatory & {
  membership?: { status: string; permission: CirclePermissionType } | null
}

type SignatoryConnection =
  | {
      edges?: Array<{ node?: SignatoryNode | null } | null | undefined> | null
    }
  | null
  | undefined

const SIGNING_PERMISSIONS = [
  CirclePermissionType.Owner,
  CirclePermissionType.Administrator,
]

/**
 * A configured signatory keeps their row after leaving the community or losing their role,
 * but the API refuses them (BookingPartiesResolver::isQualifiedSignatory).
 */
const isQualified = ({ membership }: SignatoryNode) =>
  !membership ||
  (membership.status === 'ok' &&
    SIGNING_PERMISSIONS.includes(membership.permission))

type Contract = Partial<
  Pick<
    BookingContract__DocumentFragment,
    | 'isReport'
    | 'ownerAlreadySigned'
    | 'borrowerAlreadySigned'
    | 'pdfDocument'
    | 'borrowerSignatoryName'
  >
>

export const sortedSignatories = (
  connection: SignatoryConnection
): Signatory[] =>
  (connection?.edges ?? [])
    .flatMap((edge) =>
      edge?.node && isQualified(edge.node)
        ? [
            {
              id: edge.node.id,
              position: edge.node.position,
              displayName: edge.node.displayName,
            },
          ]
        : []
    )
    .sort((a, b) => a.position - b.position)

/** The community's first qualified signatory, as the API would pick it. */
export const defaultSignatoryId = (signatories: Signatory[]): string | null =>
  signatories.reduce<Signatory | null>(
    (first, s) => (first && first.position <= s.position ? first : s),
    null
  )?.id ?? null

/**
 * Whether the upload will be stored as a report (nobody signs). The API answers NotRequired
 * for any booking without a contract row, and that row is written asynchronously after the
 * confirmation; the term, though, is resolved straight away and only for a contract. Once
 * the row exists, NotRequired means exactly that the community's settings ask for a report.
 */
export const isReportMode = (booking: {
  contractSignatureStatus?: ContractSignatureStatus | null
  effectiveDocumentTerm?: string | null
  contract?: unknown
}): boolean =>
  booking.contract
    ? booking.contractSignatureStatus === ContractSignatureStatus.NotRequired
    : booking.effectiveDocumentTerm == null

/** Nothing left to place: a report, or a document already signed on paper by both sides. */
export const isUploadSettled = (contract: Contract | null | undefined) =>
  !!contract?.isReport ||
  (!!contract?.ownerAlreadySigned && !!contract?.borrowerAlreadySigned)

export const remainingZoneIds = (contract: Contract): ZoneId[] =>
  requiredZoneIds({
    owner: !contract.ownerAlreadySigned,
    borrower: !contract.borrowerAlreadySigned,
  })

/**
 * The dropped PDF renders from its own bytes (no presigned URL round trip, no CORS); a Word
 * file was converted by the API, and a reopened dialog has no local file: both use the
 * stored PDF.
 */
export const zonesPdfSource = (
  localFile: File | null,
  contract: Contract | null | undefined
): PdfSource | null => {
  if (localFile?.type === 'application/pdf') return localFile
  return contract?.pdfDocument?.contentUrl ?? null
}

export const borrowerDisplayName = (
  contract: Contract | null | undefined,
  booking: {
    circle?: { name: string } | null
    user?: { fullname: string } | null
  }
): string =>
  contract?.borrowerSignatoryName ??
  booking.circle?.name ??
  booking.user?.fullname ??
  ''
