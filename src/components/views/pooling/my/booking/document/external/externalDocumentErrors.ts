import { CombinedGraphQLErrors } from '@apollo/client/errors'

/** Codes the upload and place mutations answer with, each with its own toast. */
const KNOWN_CODES = new Set([
  'BOOKING_IS_ACCESSORY',
  'BOOKING_NOT_CONFIRMED',
  'CONTRACT_SOURCE_NOT_EXTERNAL',
  'CONTRACT_SOURCE_EXTERNAL',
  'CONTRACT_FULLY_SIGNED',
  'CONTRACT_NOT_READY',
  'CONTRACT_ALREADY_SENT',
  'DOCUMENT_IS_REPORT',
  'DOCUMENT_CONVERSION_FAILED',
  'INVALID_OWNER_SIGNATORY',
  'NO_OWNER_SIGNATORY',
  'OWNER_SIGNATORY_WITHOUT_EMAIL',
  'BORROWER_WITHOUT_EMAIL',
  'NOTHING_TO_SIGN',
  'NO_RECIPIENT',
  'PDF_UNREADABLE',
  'PDF_ENCRYPTED',
  'PDF_TOO_COMPLEX',
  'FILE_REQUIRED',
  'SIGNATURE_FIELDS_NOT_PLACED',
  'LAYOUT_INVALID',
  'LAYOUT_MISSING_SEAT',
  'LAYOUT_UNKNOWN_SEAT',
  'LAYOUT_PAGE_OUT_OF_RANGE',
  'LAYOUT_RECT_OUT_OF_BOUNDS',
])

const TOASTS = 'toasts:pooling.booking.externalDocument'

type GraphQLErrorLike = { message?: string; extensions?: { status?: unknown } }

const graphqlErrors = (error: unknown): GraphQLErrorLike[] =>
  CombinedGraphQLErrors.is(error) ? [...error.errors] : []

const codeOf = ({ message = '', extensions }: GraphQLErrorLike) => {
  const status = extensions?.status
  // API Platform answers the rate limit with HTTP 200, an empty message and this status.
  if (status === 429) return 'RATE_LIMITED'
  if (status === 403) {
    return /Signature plan/.test(message) ? 'FEATURE_REQUIRED' : null
  }
  if (KNOWN_CODES.has(message) || message === 'FEATURE_REQUIRED') {
    return message
  }
  if (message.startsWith('UPLOAD_ERROR_')) return 'UPLOAD_ERROR'
  if (message.startsWith('LAYOUT_')) return 'LAYOUT_INVALID'
  // OfficeDocumentUploadRules, shared with material attachments, speaks plain English.
  if (message.startsWith('Unsupported file type')) {
    return 'UNSUPPORTED_FILE_TYPE'
  }
  if (message.startsWith('File exceeds')) return 'FILE_TOO_LARGE'
  return null
}

/** The first recognised code of a failed upload or place mutation, null otherwise. */
export function externalDocumentErrorCode(error: unknown): string | null {
  for (const graphqlError of graphqlErrors(error)) {
    const code = codeOf(graphqlError)
    if (code) return code
  }
  return null
}

/** Toast key for a failed mutation: the code's own message, else the step's generic one. */
export function externalDocumentErrorToastKey(
  error: unknown,
  step: 'upload' | 'zones'
): string {
  const code = externalDocumentErrorCode(error)
  if (code) return `${TOASTS}.errors.${code}`
  return step === 'upload' ? `${TOASTS}.uploadError` : `${TOASTS}.zonesError`
}
