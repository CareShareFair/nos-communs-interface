// Legacy compatibility - import from new modular architecture
import { createParser } from './parsers'
import type { ParseResult } from './parsers/types'

// Re-export types for backward compatibility

/**
 * @deprecated Use createParser() from './parsers' for better configurability
 * Legacy function maintained for backward compatibility
 */
export async function parseXlsxFile(file: File): Promise<ParseResult> {
  const parser = createParser()
  return parser.parse(file)
}

export { type ParseError, type ParseResult } from './parsers/types'
