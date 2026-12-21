// Main parser exports
// Factory function for creating parsers with custom config
import { DEFAULT_PARSER_CONFIG } from './config'
import type { ParserConfig } from './types'
import { XlsxParser } from './XlsxParser'

export { ColumnMapper } from './ColumnMapper'
export { FileValidator } from './FileValidator'
export { RowProcessor } from './RowProcessor'
export { ImageParser, PriceParser, RowIdGenerator } from './ValueParsers'
export { XlsxParser } from './XlsxParser'

// Configuration and types
export { DEFAULT_PARSER_CONFIG } from './config'
export type * from './types'

export function createParser(config: Partial<ParserConfig> = {}): XlsxParser {
  const finalConfig: ParserConfig = {
    ...DEFAULT_PARSER_CONFIG,
    ...config,
    columnMappings: {
      ...DEFAULT_PARSER_CONFIG.columnMappings,
      ...config.columnMappings,
    },
  }

  return new XlsxParser(finalConfig)
}
