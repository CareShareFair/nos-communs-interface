export type PdfLoadErrorKind = 'password' | 'invalid' | 'network' | 'unknown'

/** pdf.js throws plain `Error` subclasses identified by `name`, not importable here. */
const PDFJS_ERROR_KINDS: Record<string, PdfLoadErrorKind> = {
  PasswordException: 'password',
  InvalidPDFException: 'invalid',
  FormatError: 'invalid',
  ResponseException: 'network',
  MissingPDFException: 'network',
  UnexpectedResponseException: 'network',
}

/** A `fetch` that cannot reach the file (CORS, offline) rejects with a bare `TypeError`. */
export const classifyPdfLoadError = (error: unknown): PdfLoadErrorKind => {
  if (error instanceof TypeError) return 'network'
  if (error instanceof Error) return PDFJS_ERROR_KINDS[error.name] ?? 'unknown'
  return 'unknown'
}
