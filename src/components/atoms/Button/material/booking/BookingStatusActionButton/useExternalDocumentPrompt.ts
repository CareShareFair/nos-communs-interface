import { useApolloClient } from '@apollo/client/react'
import { useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useExternalDocumentDialog } from '@/components/views/pooling/my/booking/document/external/useExternalDocumentDialog'
import { useContractTemplatesFeature } from '@/hooks/featureFlags/useContractTemplatesFeature'
import { useContextualPath } from '@/hooks/useContextualPath'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { externalDocumentPromptAfter } from './externalDocumentPromptUtils'
import type { BookingStatusActionButtonBooking } from './types'

/**
 * Offers the external document upload right after the lender confirms. The dialog loads its
 * own context by IRI, so it works from a table row as well as from the booking page.
 */
export function useExternalDocumentPrompt(bookingIri: string) {
  const { t } = useTranslation()
  const client = useApolloClient()
  const flagOn = useContractTemplatesFeature()
  const { step, open, close } = useExternalDocumentDialog()
  const { generateContextualPath } = useContextualPath()
  // The confirmation that opened the dialog is gone once it closes: focus the booking's next
  // action instead of dropping it on the page.
  const actionsRef = useRef<HTMLDivElement>(null)
  const finalFocusEl = useCallback(
    () => actionsRef.current?.querySelector<HTMLElement>('button') ?? null,
    []
  )

  /**
   * Returns true when the upload dialog took over from the usual celebration. Reads the
   * booking as it was before the transition.
   */
  const promptAfter = useCallback(
    (
      action: string,
      booking: BookingStatusActionButtonBooking | null | undefined
    ): boolean => {
      const prompt = externalDocumentPromptAfter(action, booking, flagOn)
      if (prompt === 'documentsTab') {
        toast.info(t('toasts:pooling.booking.externalDocument.seeDocumentsTab'))
      }
      if (prompt !== 'upload') return false
      open('upload')
      return true
    },
    [flagOn, open, t]
  )

  const onClose = useCallback(() => {
    close()
    // The page or row behind still shows the booking as it was before the upload.
    refetchActiveApolloQueries(client)
  }, [close, client])

  return {
    promptAfter,
    actionsRef,
    dialogProps: {
      finalFocusEl,
      bookingIri,
      step,
      onClose,
      bookingHref: generateContextualPath('bookingShow', {
        id: extractIdFromIri(bookingIri),
      }),
    },
  }
}
