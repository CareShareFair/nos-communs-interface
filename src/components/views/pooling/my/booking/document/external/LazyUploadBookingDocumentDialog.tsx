import dynamic from 'next/dynamic'

import type { ExternalDocumentDialogStep } from './externalDocumentState'

// pdf.js stays out of the page chunk until the owner opens the dialog.
const UploadBookingDocumentDialog = dynamic(
  () =>
    import('./UploadBookingDocumentDialog').then((m) => ({
      default: m.UploadBookingDocumentDialog,
    })),
  { ssr: false }
)

type Props = {
  bookingIri: string
  /** The step to open on; null keeps the dialog (and its chunk) unmounted. */
  step: ExternalDocumentDialogStep | null
  onClose: () => void
  bookingHref?: string | null
  finalFocusEl?: () => HTMLElement | null
}

/** The upload dialog, loaded and mounted only while open. */
export function LazyUploadBookingDocumentDialog({
  bookingIri,
  step,
  onClose,
  bookingHref,
  finalFocusEl,
}: Props) {
  if (!step) return null
  return (
    <UploadBookingDocumentDialog
      bookingIri={bookingIri}
      open
      onClose={onClose}
      initialStep={step}
      bookingHref={bookingHref}
      finalFocusEl={finalFocusEl}
    />
  )
}
