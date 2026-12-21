import Compressor from 'compressorjs'
import { useMemo } from 'react'
import { create } from 'zustand'

import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { env } from '@/config/env'
import i18n from '@/translations'

import type { ImportStatus, MaterialImportRow } from './types'

/** User-facing message when an import row fails (no technical details). */
const getImportErrorMessage = (): string => {
  const t = i18n.getFixedT(i18n.language, 'translation')
  return t('pooling.my_materials.import.errors.importFailed')
}

interface ImportState {
  rows: MaterialImportRow[]
  isImporting: boolean
  isPaused: boolean
  totalRows: number
  completedRows: number
  errorRows: number
  processingRows: number
  queue: MaterialImportRow[]
  maxConcurrent: number
  activeImports: Set<string>
}

interface ImportActions {
  setRows: (rows: MaterialImportRow[]) => void
  deleteRows: (rowIds: string[]) => void
  startImport: (
    token: string,
    onComplete: () => void,
    acceptLanguage?: string,
    orderedRows?: MaterialImportRow[]
  ) => Promise<void>
  resetImport: () => void
  pauseImport: () => void
  resumeImport: () => void
  updateRowStatus: (id: string, status: ImportStatus, error?: string) => void
  updateRowData: (id: string, patch: Partial<MaterialImportRow>) => void
}

type ImportStore = ImportState & ImportActions

/** Compresses a file using CompressorJS. */
const compressFile = (file: File): Promise<File> => {
  return new Promise((resolve, reject) => {
    new Compressor(file, {
      quality: 0.8,
      maxWidth: 2048,
      maxHeight: 2048,
      success(result) {
        resolve(result as File)
      },
      error(err) {
        reject(err)
      },
    })
  })
}

/** Fetches an image URL and returns a File object. Returns null if CORS or network error. */
const fetchImageAsFile = async (url: string): Promise<File | null> => {
  if (!url || url.startsWith('data:') || url.startsWith('/')) return null
  try {
    const response = await fetch(url, { mode: 'cors' })
    if (!response.ok) return null
    const blob = await response.blob()
    const filename = url.split('/').pop()?.split('?')[0] || 'image.jpg'
    const file = new File([blob], filename, { type: blob.type })

    // Only compress if it's an image and not too small already
    if (file.type.startsWith('image/') && file.size > 200 * 1024) {
      return await compressFile(file)
    }

    return file
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[Import] Could not fetch image ${url} due to CORS or network error.`,
        error
      )
    }
    return null
  }
}

export const importSingleRow = async (
  row: MaterialImportRow,
  token: string,
  acceptLanguage?: string
): Promise<Response> => {
  const {
    id,
    name,
    slug,
    description,
    brand,
    model,
    stock,
    price,
    images,
    status,
    externalId,
    management,
  } = row

  const formData = new FormData()
  formData.append('id', id)
  formData.append('name', name)
  if (slug) formData.append('slug', slug)
  if (description) formData.append('description', description)
  if (brand) formData.append('brand', brand)
  if (model) formData.append('model', model)
  if (stock !== undefined) formData.append('stock', stock.toString())
  if (status) formData.append('status', status)
  if (externalId || slug)
    formData.append('externalId', externalId || slug || '')
  if (management) formData.append('mainOwnership', management)
  if (price) formData.append('price', price.toString())

  // Handle images and metadata
  const imagesMetadata: any[] = []

  for (let i = 0; i < images.length; i++) {
    const img = images[i]
    const url = typeof img === 'string' ? img : img.url
    const legend = typeof img === 'string' ? undefined : img.legend

    // Try to fetch the file in the browser
    const file = await fetchImageAsFile(url)

    if (file) {
      formData.append('files[]', file)
      imagesMetadata.push({
        url, // original URL
        legend,
        hasFile: true,
      })
    } else {
      // Fallback: just send the URL metadata, backend might still try to fetch it
      imagesMetadata.push({
        url,
        legend,
        hasFile: false,
      })
    }
  }

  formData.append('images_metadata', JSON.stringify(imagesMetadata))

  // Note: We DON'T set 'Content-Type' header here,
  // let the browser set it with the boundary for multipart/form-data
  const headers = withContextRequestHeader({
    Authorization: `Bearer ${token}`,
  })
  if (acceptLanguage) {
    headers['Accept-Language'] = acceptLanguage
  }

  // Remove Content-Type if it was added by withContextRequestHeader
  delete (headers as any)['Content-Type']

  const response = await fetch(`${env.API_URL}/materials/import`, {
    method: 'POST',
    headers,
    body: formData,
  })

  if (!response.ok) {
    throw new Error('Import failed')
  }

  return response
}

const useImportStore = create<ImportStore>((set, get) => ({
  rows: [],
  isImporting: false,
  isPaused: false,
  totalRows: 0,
  completedRows: 0,
  errorRows: 0,
  processingRows: 0,
  queue: [],
  maxConcurrent: 3,
  activeImports: new Set(),

  setRows: (rows) => {
    set({
      rows: rows.map((row) => ({
        ...row,
        importStatus: 'pending',
      })),
      totalRows: rows.length,
      completedRows: 0,
      errorRows: 0,
      processingRows: 0,
      queue: [],
      isImporting: false,
      isPaused: false,
      activeImports: new Set(),
    })
  },

  deleteRows: (rowIds) => {
    set((state) => {
      const newRows = state.rows.filter((row) => !rowIds.includes(row.id))

      const completed = newRows.filter(
        (row) => row.importStatus === 'success'
      ).length
      const errors = newRows.filter(
        (row) => row.importStatus === 'error'
      ).length
      const processing = newRows.filter(
        (row) => row.importStatus === 'processing'
      ).length

      const newQueue = state.queue.filter((row) => !rowIds.includes(row.id))

      const newActiveImports = new Set(state.activeImports)
      for (const id of rowIds) newActiveImports.delete(id)

      return {
        rows: newRows,
        totalRows: newRows.length,
        completedRows: completed,
        errorRows: errors,
        processingRows: processing,
        queue: newQueue,
        activeImports: newActiveImports,
      }
    })
  },

  startImport: async (token, onComplete, acceptLanguage, orderedRows) => {
    const { rows } = get()
    if (rows.length === 0) return

    const pendingRows = orderedRows
      ? orderedRows.filter((row) => row.importStatus === 'pending')
      : rows
          .filter((row) => row.importStatus === 'pending')
          .sort((a, b) => a.originalRowIndex - b.originalRowIndex)

    set({
      isImporting: true,
      isPaused: false,
      queue: [...pendingRows],
      processingRows: 0,
      activeImports: new Set(),
    })

    const processNextItems = async () => {
      const state = useImportStore.getState()

      if (state.isPaused) {
        setTimeout(() => processNextItems(), 100)
        return
      }

      if (state.queue.length === 0 && state.activeImports.size === 0) {
        useImportStore.setState({ isImporting: false })
        onComplete()
        return
      }

      // Process one item when queue has capacity
      if (
        state.activeImports.size < state.maxConcurrent &&
        state.queue.length > 0
      ) {
        const nextItem = state.queue[0]
        const newQueue = state.queue.slice(1)
        const newActiveImports = new Set(state.activeImports)
        newActiveImports.add(nextItem.id)

        useImportStore.setState({
          queue: newQueue,
          activeImports: newActiveImports,
        })

        const processItem = async () => {
          useImportStore.getState().updateRowStatus(nextItem.id, 'processing')

          try {
            await importSingleRow(nextItem, token, acceptLanguage)
            useImportStore.getState().updateRowStatus(nextItem.id, 'success')
          } catch (error) {
            if (process.env.NODE_ENV !== 'production') {
              console.error('[Import]', error)
            }
            useImportStore
              .getState()
              .updateRowStatus(nextItem.id, 'error', getImportErrorMessage())
          } finally {
            const currentState = useImportStore.getState()
            const updatedActiveImports = new Set(currentState.activeImports)
            updatedActiveImports.delete(nextItem.id)

            useImportStore.setState({
              activeImports: updatedActiveImports,
            })

            // Rerun immediately to process the next item
            processNextItems()
          }
        }

        processItem()
      }

      // Always rerun to see if more work is queued
      setTimeout(() => processNextItems(), 10)
    }

    processNextItems()
  },

  resetImport: () => {
    set({
      rows: [],
      isImporting: false,
      isPaused: false,
      totalRows: 0,
      completedRows: 0,
      errorRows: 0,
      processingRows: 0,
      queue: [],
      activeImports: new Set(),
    })
  },

  pauseImport: () => {
    set({ isPaused: true })
  },

  resumeImport: () => {
    set({ isPaused: false })
  },

  updateRowStatus: (id, importStatus, error) => {
    set((state) => {
      const newRows = state.rows.map((row) =>
        row.id === id ? { ...row, importStatus, error } : row
      )

      const completed = newRows.filter(
        (row) => row.importStatus === 'success'
      ).length
      const errors = newRows.filter(
        (row) => row.importStatus === 'error'
      ).length
      const processing = newRows.filter(
        (row) => row.importStatus === 'processing'
      ).length

      return {
        rows: newRows,
        completedRows: completed,
        errorRows: errors,
        processingRows: processing,
      }
    })
  },

  updateRowData: (id, patch) => {
    set((state) => ({
      rows: state.rows.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    }))
  },
}))

export const useImportManager = () => {
  const store = useImportStore()

  return {
    rows: store.rows,
    isImporting: store.isImporting,
    isPaused: store.isPaused,
    setRows: store.setRows,
    deleteRows: store.deleteRows,
    startImport: store.startImport,
    resetImport: store.resetImport,
    pauseImport: store.pauseImport,
    resumeImport: store.resumeImport,
    updateRowData: store.updateRowData,
  }
}

export const useImportStats = () => {
  const { totalRows, completedRows, errorRows, processingRows, isImporting } =
    useImportStore()

  const pendingRows = useMemo(
    () => Math.max(0, totalRows - completedRows - errorRows - processingRows),
    [totalRows, completedRows, errorRows, processingRows]
  )

  const isComplete = useMemo(
    () =>
      totalRows > 0 && completedRows + errorRows >= totalRows && !isImporting,
    [totalRows, completedRows, errorRows, isImporting]
  )

  const progress = useMemo(
    () =>
      totalRows > 0
        ? Math.round(((completedRows + errorRows) / totalRows) * 100)
        : 0,
    [totalRows, completedRows, errorRows]
  )

  const isPaused = useImportStore((state) => state.isPaused)

  return {
    totalRows,
    completedRows,
    errorRows,
    processingRows,
    pendingRows,
    isComplete,
    progress,
    isPaused,
  }
}

export { useImportStore }
