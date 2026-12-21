import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useTracking } from '@/hooks/useTracking'

import type { LabelFormat, LabelSpec } from './labelTypes'

/**
 * Orchestrates label downloads: runs the export, tracks the busy state and
 * reports the outcome through toasts.
 */
export const useLabelDownload = () => {
  const { t } = useTranslation()
  const { captureEvent, captureException } = useTracking()
  const [busy, setBusy] = useState(false)

  const run = useCallback(
    async (
      task: () => Promise<void>,
      artifactLabel: string,
      format: LabelFormat,
      count: number
    ) => {
      setBusy(true)
      try {
        await task()
        toast.success(
          t('toasts:pooling.labels.download.success', {
            label: artifactLabel,
            format: format.toUpperCase(),
          })
        )
        captureEvent('label_downloaded', { format, count })
      } catch (error) {
        captureException(error as Error)
        toast.error(t('toasts:pooling.labels.download.error'))
      } finally {
        setBusy(false)
      }
    },
    [t, captureEvent, captureException]
  )

  /** Downloads a single label in the requested format. */
  const download = useCallback(
    (spec: LabelSpec, format: LabelFormat, artifactLabel: string) =>
      run(
        // Lazy-loaded so the label template (embedded logo) stays out of the route chunks
        async () => {
          const { exportLabel } = await import('./labelExportUtils')
          await exportLabel(spec, format)
        },
        artifactLabel,
        format,
        1
      ),
    [run]
  )

  /**
   * Downloads a batch of labels as one file: a multi-page A4 PDF sheet, or a
   * .zip of SVG/PNG files.
   */
  const downloadAll = useCallback(
    (
      specs: LabelSpec[],
      format: LabelFormat,
      zipBaseName: string,
      artifactLabel: string
    ) =>
      run(
        async () => {
          const { exportLabelsSheetPdf, exportLabelsZip } =
            await import('./labelExportUtils')
          await (format === 'pdf'
            ? exportLabelsSheetPdf(specs, zipBaseName)
            : exportLabelsZip(specs, format, zipBaseName))
        },
        artifactLabel,
        format,
        specs.length
      ),
    [run]
  )

  return { busy, download, downloadAll }
}
