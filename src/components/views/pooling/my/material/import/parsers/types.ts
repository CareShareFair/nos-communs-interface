import type { MaterialImportRow } from '../types'

export type ParseError =
  | 'EMPTY_FILE'
  | 'NO_NAME_COLUMN'
  | 'PARSE_ERROR'
  | 'INVALID_FORMAT'
  | 'CORRUPTED_FILE'
  | 'UNSUPPORTED_FORMAT'
  | 'DUPLICATE_COLUMNS'
  | 'MISSING_DATA'

export interface ParseResult {
  success: boolean
  data?: MaterialImportRow[]
  error?: ParseError
  errorDetails?: string
  stats?: {
    totalRows: number
    validRows: number
    emptyRows: number
    duplicateNames: number
    warnings: string[]
  }
}

export interface ColumnMapping {
  [fieldName: string]: string[]
}

export interface ParsedRow {
  [key: string]: unknown
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
}

export interface FileValidationResult {
  isValid: boolean
  error?: ParseError
  errorDetails?: string
}

export interface ParserConfig {
  maxFileSize: number
  supportedExtensions: string[]
  maxImages: number
  columnMappings: ColumnMapping
}

export interface IFileValidator {
  validateFile(file: File): Promise<FileValidationResult>
}

export interface IColumnMapper {
  mapColumns(headers: string[]): { [index: string]: string }
  hasRequiredColumns(mapping: { [index: string]: string }): boolean
}

export interface IRowProcessor {
  processRow(
    rowData: unknown[],
    headers: string[],
    columnMapping: { [index: string]: string },
    rowIndex: number
  ): MaterialImportRow | null
}

export interface IParser {
  parse(file: File): Promise<ParseResult>
}
