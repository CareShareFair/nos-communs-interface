import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { describe, expect, it } from 'vitest'

import {
  externalDocumentErrorCode,
  externalDocumentErrorToastKey,
} from '../externalDocumentErrors'

const graphqlError = (message: string, status?: number) =>
  new CombinedGraphQLErrors({
    errors: [{ message, extensions: status ? { status } : {} }],
  })

describe('externalDocumentErrorCode', () => {
  it('reads the code the API sends back as the message', () => {
    expect(externalDocumentErrorCode(graphqlError('PDF_ENCRYPTED', 400))).toBe(
      'PDF_ENCRYPTED'
    )
    expect(
      externalDocumentErrorCode(graphqlError('BORROWER_WITHOUT_EMAIL', 400))
    ).toBe('BORROWER_WITHOUT_EMAIL')
  })

  it('recognises a PDF refused for exhausting the parsing bounds', () => {
    expect(
      externalDocumentErrorCode(graphqlError('PDF_TOO_COMPLEX', 400))
    ).toBe('PDF_TOO_COMPLEX')
  })

  it('folds the PHP upload error number into one code', () => {
    expect(externalDocumentErrorCode(graphqlError('UPLOAD_ERROR_1', 400))).toBe(
      'UPLOAD_ERROR'
    )
  })

  it('keeps the known layout codes and folds the unknown ones', () => {
    expect(
      externalDocumentErrorCode(graphqlError('LAYOUT_PAGE_OUT_OF_RANGE', 400))
    ).toBe('LAYOUT_PAGE_OUT_OF_RANGE')
    expect(
      externalDocumentErrorCode(graphqlError('LAYOUT_SOMETHING_NEW', 400))
    ).toBe('LAYOUT_INVALID')
  })

  it('names the shared upload rules, which answer in plain English', () => {
    expect(
      externalDocumentErrorCode(
        graphqlError('Unsupported file type. Allowed: PDF, DOC, DOCX.', 400)
      )
    ).toBe('UNSUPPORTED_FILE_TYPE')
    expect(
      externalDocumentErrorCode(
        graphqlError('File exceeds the 10 MB size limit.', 400)
      )
    ).toBe('FILE_TOO_LARGE')
  })

  it('recognises the rate limit by its status, its message being empty', () => {
    expect(externalDocumentErrorCode(graphqlError('', 429))).toBe(
      'RATE_LIMITED'
    )
  })

  it('recognises the missing plan behind a 403', () => {
    expect(
      externalDocumentErrorCode(
        graphqlError(
          'Uploading external booking documents requires the Signature plan.',
          403
        )
      )
    ).toBe('FEATURE_REQUIRED')
    expect(externalDocumentErrorCode(graphqlError('Access Denied.', 403))).toBe(
      null
    )
  })

  it('returns null for anything else', () => {
    expect(externalDocumentErrorCode(graphqlError('Boom', 500))).toBe(null)
    expect(externalDocumentErrorCode(new Error('Failed to fetch'))).toBe(null)
    expect(externalDocumentErrorCode(undefined)).toBe(null)
  })
})

describe('externalDocumentErrorToastKey', () => {
  it('points at the code toast, or at the fallback', () => {
    expect(
      externalDocumentErrorToastKey(graphqlError('NO_RECIPIENT', 400), 'zones')
    ).toBe('toasts:pooling.booking.externalDocument.errors.NO_RECIPIENT')
    expect(externalDocumentErrorToastKey(new Error('x'), 'upload')).toBe(
      'toasts:pooling.booking.externalDocument.uploadError'
    )
    expect(externalDocumentErrorToastKey(new Error('x'), 'zones')).toBe(
      'toasts:pooling.booking.externalDocument.zonesError'
    )
  })
})
