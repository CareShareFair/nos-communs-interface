import i18n from '@/translations'

import type {
  FileValidationResult,
  IFileValidator,
  ParserConfig,
} from './types'

export class FileValidator implements IFileValidator {
  constructor(private config: ParserConfig) {}

  async validateFile(file: File): Promise<FileValidationResult> {
    const t = i18n.getFixedT(i18n.language, 'translation')

    // Empty file check
    if (file.size === 0) {
      return {
        isValid: false,
        error: 'EMPTY_FILE',
        errorDetails: t('pooling.my_materials.import.errors.emptyFile'),
      }
    }

    // File size check
    if (file.size > this.config.maxFileSize) {
      return {
        isValid: false,
        error: 'INVALID_FORMAT',
        errorDetails: t('pooling.my_materials.import.errors.fileTooLarge'),
      }
    }

    // File format check
    const extension = file.name.toLowerCase().split('.').pop()
    if (!extension || !this.config.supportedExtensions.includes(extension)) {
      return {
        isValid: false,
        error: 'UNSUPPORTED_FORMAT',
        errorDetails: t('pooling.my_materials.import.errors.unsupportedFormat'),
      }
    }

    return { isValid: true }
  }
}
