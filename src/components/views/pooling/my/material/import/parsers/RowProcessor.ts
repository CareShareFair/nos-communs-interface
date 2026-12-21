import type { MaterialImportRow } from '../types'
import type { IRowProcessor, ParserConfig } from './types'
import { ImageParser, PriceParser, RowIdGenerator } from './ValueParsers'

export class RowProcessor implements IRowProcessor {
  private imageParser: ImageParser

  constructor(private config: ParserConfig) {
    this.imageParser = new ImageParser(config.maxImages)
  }

  private isRowValid(row: Record<string, unknown>): boolean {
    const name = String(row.name || '').trim()
    return name.length > 0 && name !== 'undefined' && name !== 'null'
  }

  processRow(
    rowData: unknown[],
    headers: string[],
    columnMapping: { [index: string]: string },
    rowIndex: number
  ): MaterialImportRow | null {
    const rowObject: Record<string, unknown> = {}

    for (const [index] of headers.entries()) {
      const mappedField = columnMapping[index]
      if (mappedField && rowData[index] !== undefined) {
        rowObject[mappedField] = rowData[index]
      }
    }

    if (!this.isRowValid(rowObject)) {
      return null
    }

    const name = String(rowObject.name || '').trim()
    const slug = String(rowObject.slug || '').trim() || undefined
    const description = String(rowObject.description || '').trim() || undefined
    const brand = String(rowObject.brand || '').trim() || undefined
    const model = String(rowObject.model || '').trim() || undefined
    const status = (String(rowObject.status || 'published').trim() ||
      undefined) as 'published' | 'draft' | 'paused' | undefined
    const price = PriceParser.parse(rowObject.price) || undefined
    const externalId = String(rowObject.externalId || '').trim() || undefined
    const hasManagementColumn = Object.prototype.hasOwnProperty.call(
      rowObject,
      'management'
    )
    const management = hasManagementColumn
      ? String(rowObject.management || '').trim() || null
      : undefined
    const images = this.imageParser.parseImages(rowData, columnMapping)

    return {
      id: RowIdGenerator.generate(rowIndex, name),
      name,
      slug,
      description,
      brand,
      model,
      price,
      images,
      status,
      externalId,
      management,
      importStatus: 'pending',
      originalRowIndex: rowIndex,
      selected: false,
    }
  }
}
