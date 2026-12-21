import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { SplitMenuItem } from '@/components/atoms/Button/SplitButton'

import type {
  ExternalDocumentDialogStep,
  ExternalDocumentState,
} from './externalDocumentState'

export type ExternalReplaceState = Pick<
  ExternalDocumentState,
  'canReplace' | 'replaceLocked'
>

type UseExternalReplaceActionsArgs = {
  state?: ExternalReplaceState
  /** A signature request is out: replacing the file cancels it. */
  sent: boolean
  onOpen?: (step: ExternalDocumentDialogStep) => void
}

/**
 * Replacing an uploaded document, from the contract panel or the terms-changed banner: behind
 * a confirmation once signers were asked. The zones are never moved from there: before
 * sending, the pending row places them; once sent, only a new upload moves them.
 */
export function useExternalReplaceActions({
  state,
  sent,
  onOpen,
}: UseExternalReplaceActionsArgs) {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const canReplace = !!onOpen && !!state?.canReplace
  const offered = !!onOpen && (canReplace || !!state?.replaceLocked)

  const requestReplace = useCallback(() => {
    if (sent) {
      setConfirmOpen(true)
      return
    }
    onOpen?.('upload')
  }, [onOpen, sent])

  const confirmReplace = useCallback(() => {
    setConfirmOpen(false)
    onOpen?.('upload')
  }, [onOpen])

  const menuItems = useMemo<SplitMenuItem[]>(
    () =>
      offered
        ? [
            {
              value: 'replace-document',
              label: t(
                'pooling.booking.show.documents.external.replaceDocument'
              ),
              disabled: !canReplace,
              onClick: requestReplace,
            },
          ]
        : [],
    [offered, canReplace, requestReplace, t]
  )

  return {
    menuItems,
    canReplace,
    requestReplace,
    confirmOpen,
    setConfirmOpen,
    confirmReplace,
  }
}
