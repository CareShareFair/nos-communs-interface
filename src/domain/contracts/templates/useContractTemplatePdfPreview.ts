import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'

import {
  type ContractTemplatePdfPreviewInput,
  fetchContractTemplatePdfPreview,
  reservePdfTab,
  showPdfInTab,
} from './contractTemplatePdfPreview'

/** The "Aperçu PDF" action, with its pending state and failure toast. */
export function useContractTemplatePdfPreview() {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const [pending, setPending] = useState(false)

  const previewPdf = useCallback(
    async (input: ContractTemplatePdfPreviewInput) => {
      // Before any await: the tab must open within the click.
      const tab = reservePdfTab()
      setPending(true)
      try {
        const blob = await fetchContractTemplatePdfPreview(input, {
          token: token ?? undefined,
          language: i18n.language,
        })
        showPdfInTab(tab, blob)
      } catch {
        tab?.close()
        toast.error(t('contracts.templates.pdfError'))
      } finally {
        setPending(false)
      }
    },
    [i18n.language, t, token]
  )

  return { previewPdf, previewPending: pending }
}
