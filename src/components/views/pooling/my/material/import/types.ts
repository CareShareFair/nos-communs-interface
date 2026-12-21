export interface ImageImportData {
  url: string
  legend?: string
}

export interface MaterialImportRow {
  id: string
  name: string
  slug?: string
  description?: string
  brand?: string
  model?: string
  stock?: number
  price?: number
  images: (string | ImageImportData)[]
  error?: string
  originalRowIndex: number
  status: 'published' | 'draft' | 'paused' | undefined
  importStatus: ImportStatus
  externalId?: string
  management?: string | null
  selected: boolean
}

export type ImportStatus = 'pending' | 'processing' | 'success' | 'error'

export interface ImportResult {
  successCount: number
  totalProcessed: number
  errorCount: number
  errors: string[]
}

export interface ImportStore {
  rows: MaterialImportRow[]
  isImporting: boolean
  isPaused: boolean
  completedCount: number
  concurrentImports: number
  maxConcurrentImports: number

  // Actions
  setRows: (rows: MaterialImportRow[]) => void
  importSingleRow: (rowId: string, authToken: string) => Promise<void>
  startImport: (
    authToken: string,
    onImportSuccess: () => void,
    language: string
  ) => Promise<void>
  pauseImport: () => void
  resumeImport: () => void
  updateRowStatus: (id: string, status: ImportStatus, error?: string) => void
  resetImport: () => void
}

export interface ParsedMaterialData {
  name: string
  description?: string
  brand?: string
  model?: string
  stock?: number
  price?: number
  images: (string | ImageImportData)[]
  [key: string]: unknown
}
