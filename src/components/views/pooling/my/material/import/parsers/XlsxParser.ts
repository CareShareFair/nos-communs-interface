import type * as XLSX from 'xlsx'

import i18n, { chargerAnglais, LANGUES } from '@/translations'

import type { MaterialImportRow } from '../types'
import { ColumnMapper } from './ColumnMapper'
import { DEFAULT_PARSER_CONFIG } from './config'
import { FileValidator } from './FileValidator'
import { RowProcessor } from './RowProcessor'
import type { IParser, ParseError, ParserConfig, ParseResult } from './types'

export class XlsxParser implements IParser {
  private fileValidator: FileValidator
  private columnMapper: ColumnMapper
  private rowProcessor: RowProcessor

  constructor(private config: ParserConfig = DEFAULT_PARSER_CONFIG) {
    this.fileValidator = new FileValidator(config)
    const t = i18n.getFixedT(i18n.language, 'translation')
    const languages = [...LANGUES]
    this.columnMapper = new ColumnMapper(config, t, languages)
    this.rowProcessor = new RowProcessor(config)
  }

  async parse(file: File): Promise<ParseResult> {
    // Nos Communs : les en-têtes anglais d'un fichier ne sont reconnus qu'avec les textes
    // anglais, chargés à la demande (voir src/translations/index.ts).
    await chargerAnglais()
    this.columnMapper = new ColumnMapper(
      this.config,
      i18n.getFixedT(i18n.language, 'translation'),
      [...LANGUES]
    )
    const t = i18n.getFixedT(i18n.language, 'translation')

    try {
      // Step 1: Validate file
      const fileValidation = await this.fileValidator.validateFile(file)
      if (!fileValidation.isValid) {
        return {
          success: false,
          error: fileValidation.error!,
          errorDetails: fileValidation.errorDetails!,
        }
      }

      // Step 2: Read and parse Excel file
      const workbook = await this.readWorkbook(file)
      if (!workbook.success) {
        return workbook
      }

      // Step 3: Extract data from worksheet
      const jsonData = await this.extractJsonData(workbook.data!)
      if (!jsonData.success) {
        return jsonData
      }

      // Step 4: Validate data structure
      const dataValidation = this.validateDataStructure(jsonData.data!)
      if (!dataValidation.success) {
        return dataValidation
      }

      // Step 5: Map columns
      const headers = jsonData.data![0] as string[]
      const columnMapping = this.columnMapper.mapColumns(headers)

      if (!this.columnMapper.hasRequiredColumns(columnMapping)) {
        return {
          success: false,
          error: 'NO_NAME_COLUMN',
          errorDetails: t('pooling.my_materials.import.errors.noNameColumn', {
            headers: headers.join(', '),
          }),
        }
      }

      // Step 6: Process rows
      const processResult = this.processRows(
        jsonData.data!,
        headers,
        columnMapping
      )

      return processResult
    } catch (parseError) {
      return {
        success: false,
        error: 'PARSE_ERROR',
        errorDetails:
          parseError instanceof Error
            ? parseError.message
            : t('pooling.my_materials.import.errors.unknownError'),
      }
    }
  }

  private async readWorkbook(
    file: File
  ): Promise<
    | { success: true; data: XLSX.WorkBook }
    | { success: false; error: ParseError; errorDetails: string }
  > {
    const t = i18n.getFixedT(i18n.language, 'translation')

    try {
      // Loaded lazily so the ~1 MB SheetJS library stays out of the route chunk
      // until the user actually imports a file.
      const xlsx = await import('xlsx')
      const buffer = await file.arrayBuffer()
      const workbook = xlsx.read(buffer, {
        type: 'buffer',
        codepage: 65_001, // UTF-8
        cellDates: false,
        cellNF: false,
        cellText: true,
      })

      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return {
          success: false,
          error: 'EMPTY_FILE',
          errorDetails: t('pooling.my_materials.import.errors.noSheets'),
        }
      }

      return { success: true, data: workbook }
    } catch {
      return {
        success: false,
        error: 'CORRUPTED_FILE',
        errorDetails: t('pooling.my_materials.import.errors.corruptedFile'),
      }
    }
  }

  private async extractJsonData(
    workbook: XLSX.WorkBook
  ): Promise<
    | { success: true; data: unknown[] }
    | { success: false; error: ParseError; errorDetails: string }
  > {
    const t = i18n.getFixedT(i18n.language, 'translation')

    try {
      const firstSheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[firstSheetName]

      if (!worksheet) {
        return {
          success: false,
          error: 'EMPTY_FILE',
          errorDetails: t('pooling.my_materials.import.errors.emptySheet'),
        }
      }

      const xlsx = await import('xlsx')
      const jsonData = xlsx.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        blankrows: false,
        raw: false,
      })

      return { success: true, data: jsonData }
    } catch {
      return {
        success: false,
        error: 'PARSE_ERROR',
        errorDetails: t('pooling.my_materials.import.errors.conversionError'),
      }
    }
  }

  private validateDataStructure(jsonData: unknown[]): ParseResult {
    const t = i18n.getFixedT(i18n.language, 'translation')

    if (!jsonData || jsonData.length === 0) {
      return {
        success: false,
        error: 'EMPTY_FILE',
        errorDetails: t('pooling.my_materials.import.errors.emptyFile'),
      }
    }

    if (jsonData.length < 2) {
      return {
        success: false,
        error: 'MISSING_DATA',
        errorDetails: t('pooling.my_materials.import.errors.missingData'),
      }
    }

    const headers = jsonData[0] as string[]
    if (!headers || headers.length === 0) {
      return {
        success: false,
        error: 'MISSING_DATA',
        errorDetails: t('pooling.my_materials.import.errors.noHeaders'),
      }
    }

    return { success: true }
  }

  private processRows(
    jsonData: unknown[],
    headers: string[],
    columnMapping: { [index: string]: string }
  ): ParseResult {
    const t = i18n.getFixedT(i18n.language, 'translation')

    const rows: MaterialImportRow[] = []
    const stats = {
      totalRows: jsonData.length - 1,
      validRows: 0,
      emptyRows: 0,
      duplicateNames: 0,
      warnings: [] as string[],
    }

    for (let i = 1; i < jsonData.length; i++) {
      const rowData = jsonData[i] as unknown[]

      if (
        !rowData ||
        rowData.every((cell) => !cell || String(cell).trim() === '')
      ) {
        stats.emptyRows++
      } else {
        const materialRow = this.rowProcessor.processRow(
          rowData,
          headers,
          columnMapping,
          i
        )

        if (materialRow) {
          rows.push(materialRow)
          stats.validRows++
        } else {
          stats.emptyRows++
        }
      }
    }

    if (rows.length === 0) {
      return {
        success: false,
        error: 'MISSING_DATA',
        errorDetails: t('pooling.my_materials.import.errors.noValidRows'),
      }
    }

    if (stats.emptyRows > 0) {
      stats.warnings.push(
        t('pooling.my_materials.import.stats.emptyRowsIgnored', {
          count: stats.emptyRows,
        })
      )
    }

    return {
      success: true,
      data: rows,
      stats,
    }
  }
}
