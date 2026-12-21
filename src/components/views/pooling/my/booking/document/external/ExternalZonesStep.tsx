import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import type { BookingContract__DocumentFragment } from '@/graphql/api/generated'

import { SignatureZonesStep } from './SignatureZonesStep'
import { remainingZoneIds, zonesPdfSource } from './uploadDialogUtils'
import { usePdfDocument } from './usePdfDocument'
import { useSignatureZones } from './useSignatureZones'
import { useUploadBookingDocument } from './useUploadBookingDocument'

type Props = {
  bookingIri: string
  contract: BookingContract__DocumentFragment
  /** The file just dropped, rendered from memory; null when reopening a stored document. */
  localFile: File | null
  borrowerName: string
  onSent: () => void
  /** Whether the user moved a zone, to confirm before the dialog closes. */
  onTouchedChange: (touched: boolean) => void
}

/** The zones step wired to its document, its remembered layout and the send mutation. */
export const ExternalZonesStep = ({
  bookingIri,
  contract,
  localFile,
  borrowerName,
  onSent,
  onTouchedChange,
}: Props) => {
  const { t } = useTranslation()
  // Frozen at mount: a refetch brings a new presigned URL and new layout objects, which
  // would reload the PDF or prefill again under the user's hands.
  const [source] = useState(() => zonesPdfSource(localFile, contract))
  const [suggestedLayout] = useState(
    () =>
      contract.signatureFieldLayout ??
      contract.suggestedSignatureFieldLayout ??
      undefined
  )
  const [required] = useState(() => remainingZoneIds(contract))

  const pdf = usePdfDocument(source)
  const zones = useSignatureZones({
    required,
    numPages: pdf.numPages,
    suggestedLayout,
  })
  const { place, placing } = useUploadBookingDocument(bookingIri)

  useEffect(
    () => onTouchedChange(zones.touched),
    [onTouchedChange, zones.touched]
  )

  const ownerNames: unknown = contract.ownerSignatoryNames
  const ownerName =
    (Array.isArray(ownerNames) && typeof ownerNames[0] === 'string'
      ? ownerNames[0]
      : contract.ownerSignatoryName) ?? undefined

  const submit = async () => {
    if (await place(zones.layout)) onSent()
  }

  return (
    <SignatureZonesStep
      pdf={pdf}
      zones={zones}
      partyNames={{ 'owner:0': ownerName, borrower: borrowerName || undefined }}
      originalUrl={contract.pdfDocument?.contentUrl}
      footer={
        <Button
          colorPalette="brand"
          disabled={!zones.complete}
          loading={placing}
          onClick={() => void submit()}
        >
          {t('pooling.booking.externalDocument.dialog.zones.submit')}
        </Button>
      }
    />
  )
}
