import { useCallback, useState } from 'react'

import type { ExternalDocumentDialogStep } from './externalDocumentState'

/** Which step the external document dialog is open on, null while it is closed. */
export function useExternalDocumentDialog() {
  const [step, setStep] = useState<ExternalDocumentDialogStep | null>(null)
  const open = useCallback(
    (next: ExternalDocumentDialogStep) => setStep(next),
    []
  )
  const close = useCallback(() => setStep(null), [])

  return { step, open, close }
}
