import type { IColumnMapper, ParserConfig } from './types'

export class ColumnMapper implements IColumnMapper {
  private importHeadersByLang: Record<string, Record<string, string[]>> = {}

  constructor(
    private config: ParserConfig,
    private t: (key: string, options?: { lng?: string }) => string,
    private languages: string[]
  ) {
    this.generateTranslationHeaders()
  }

  private generateTranslationHeaders(): void {
    for (const lng of this.languages) {
      this.importHeadersByLang[lng] = {
        name: [this.t('pooling.my_materials.import.file.name', { lng })],
        description: [
          this.t('pooling.my_materials.import.file.description', {
            lng,
          }),
        ],
        brand: [this.t('pooling.my_materials.import.file.brand', { lng })],
        model: [this.t('pooling.my_materials.import.file.model', { lng })],
        stock: [this.t('pooling.my_materials.import.file.stock', { lng })],
        price: [this.t('pooling.my_materials.import.file.price', { lng })],
        reference: [
          this.t('pooling.my_materials.import.file.reference', {
            lng,
          }),
        ],
        externalId: [
          this.t('pooling.my_materials.import.file.externalId', {
            lng,
          }),
        ],
        slug: [this.t('pooling.my_materials.import.file.slug', { lng })],
        management: [
          this.t('pooling.my_materials.import.file.management', { lng }),
        ],
        status: [this.t('pooling.my_materials.import.file.status', { lng })],
        images: [this.t('pooling.my_materials.import.file.images', { lng })],
      }
    }
  }

  private findColumnMapping(columnName: string): string | null {
    if (!columnName?.trim()) return null

    const normalizedColumnName = columnName.trim().toLowerCase()

    // 1. Match translated headers (supported locales)
    for (const lng of this.languages) {
      const headers = this.importHeadersByLang[lng]
      for (const [fieldName, translations] of Object.entries(headers)) {
        const isMatch = translations.some(
          (translation) =>
            translation.trim().toLowerCase() === normalizedColumnName
        )
        if (isMatch) return fieldName
      }
    }

    // 2. Fallback: config column aliases (e.g. backend template labels)
    const { columnMappings } = this.config
    for (const [fieldName, aliases] of Object.entries(columnMappings)) {
      const isMatch = aliases.some(
        (alias) => alias.trim().toLowerCase() === normalizedColumnName
      )
      if (isMatch) return fieldName
    }

    return null
  }

  mapColumns(headers: string[]): { [index: string]: string } {
    const columnMapping: { [index: string]: string } = {}

    for (const [index, header] of headers.entries()) {
      if (!header?.trim()) continue

      const mappedField = this.findColumnMapping(header)
      if (mappedField) {
        columnMapping[index] = mappedField
      }
    }

    return columnMapping
  }

  hasRequiredColumns(mapping: { [index: string]: string }): boolean {
    const mappedFields = Object.values(mapping)
    return mappedFields.includes('name')
  }
}
