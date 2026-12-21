import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { env } from '@/config/env'

/** Gotenberg prints synchronously; a preview that needs longer than this is not coming. */
const REQUEST_TIMEOUT_MS = 30_000

/** The draft as the update mutation shapes it (see toDraftPayload); the back validates it. */
export type ContractTemplateDraftPayload = Record<string, unknown>

export type ContractTemplatePdfPreviewInput = {
  /** Template IRI; omitted for a draft-only preview. */
  template?: string
  draft?: ContractTemplateDraftPayload
  sampleKey?: string
  locale?: string
}

/**
 * `POST /pooling/contract-templates/preview.pdf` — the "Aperçu PDF" button. Returns the PDF
 * blob; the caller opens it in a new tab. Same rendering as the HTML preview, printed.
 */
export async function fetchContractTemplatePdfPreview(
  input: ContractTemplatePdfPreviewInput,
  auth: { token?: string; language: string }
): Promise<Blob> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(
      `${env.API_URL}/pooling/contract-templates/preview.pdf`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: withContextRequestHeader({
          ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
          'accept-language': auth.language,
          'Content-Type': 'application/json',
          Accept: 'application/pdf',
        }),
        body: JSON.stringify(input),
      }
    )
    if (!response.ok) {
      throw new Error(`Preview failed with HTTP ${response.status}`)
    }

    return await response.blob()
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Opens the preview tab synchronously, while the click still counts as a user gesture: the
 * PDF arrives seconds later, when a fresh window.open would be blocked. Null when blocked.
 */
export function reservePdfTab(): Window | null {
  return window.open('', '_blank')
}

/**
 * Loads the PDF into the reserved tab, or downloads it when the browser blocked the tab.
 * Never navigates the app's own tab: an editor with unsaved edits would lose them.
 */
export function showPdfInTab(tab: Window | null, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  if (tab) {
    tab.opener = null
    tab.location.href = url
  } else {
    const link = document.createElement('a')
    link.href = url
    link.download = 'apercu.pdf'
    link.click()
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
