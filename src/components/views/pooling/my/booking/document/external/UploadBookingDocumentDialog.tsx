import { useQuery } from '@apollo/client/react'
import { Center, Spinner } from '@chakra-ui/react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Alert } from '@/components/ui/alert'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  type BookingContract__DocumentFragment,
  BookingExternalDocumentContextDocument,
} from '@/graphql/api/generated'

import { DocumentUploadStep } from './DocumentUploadStep'
import type { ExternalDocumentDialogStep } from './externalDocumentState'
import { ExternalZonesStep } from './ExternalZonesStep'
import {
  borrowerDisplayName,
  isReportMode,
  isUploadSettled,
  sortedSignatories,
} from './uploadDialogUtils'
import { UploadSuccessState } from './UploadSuccessState'

type Step = ExternalDocumentDialogStep | 'done'

type Props = {
  bookingIri: string
  open: boolean
  onClose: () => void
  initialStep: ExternalDocumentDialogStep
  /** The booking page, where "View the booking" leads unless already there. */
  bookingHref?: string | null
  /**
   * Where focus lands once the dialog is gone: the element that opened it is usually
   * replaced by then (the booking moved on, the documents row changed phase).
   */
  finalFocusEl?: () => HTMLElement | null
}

const KEY = 'pooling.booking.externalDocument.dialog'

/** Upload the community's file, then place where the remaining sides sign and send it. */
export const UploadBookingDocumentDialog = ({
  bookingIri,
  open,
  onClose,
  initialStep,
  bookingHref,
  finalFocusEl,
}: Props) => {
  const { t } = useTranslation()
  const [step, setStep] = useState<Step>(initialStep)
  const [uploaded, setUploaded] = useState<{
    contract: BookingContract__DocumentFragment
    file: File
  } | null>(null)
  const [touched, setTouched] = useState(false)
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false)

  // Network-only: a reopened dialog needs a fresh presigned URL for the stored PDF.
  const { data, error } = useQuery(BookingExternalDocumentContextDocument, {
    variables: { id: bookingIri },
    fetchPolicy: 'network-only',
    skip: !open,
  })
  const booking = data?.materialBooking
  // The upload's own answer first: the context refetch may still be on its way.
  const contract = uploaded?.contract ?? booking?.contract ?? null
  const reportMode = !!booking && isReportMode(booking)
  const term = reportMode
    ? t('pooling.booking.show.documents.report')
    : (booking?.effectiveDocumentTerm ??
      contract?.documentTerm ??
      t('pooling.booking.show.documents.contract'))

  const requestClose = useCallback(() => {
    if (step === 'zones' && touched) setConfirmCloseOpen(true)
    else onClose()
  }, [onClose, step, touched])

  const onUploaded = useCallback(
    (next: BookingContract__DocumentFragment, file: File) => {
      setUploaded({ contract: next, file })
      setStep(isUploadSettled(next) ? 'done' : 'zones')
    },
    []
  )

  const renderStep = () => {
    if (!booking) {
      return error ? (
        <Alert status="error" title={t(`${KEY}.loadError`)} />
      ) : (
        <Center py={10}>
          <Spinner />
        </Center>
      )
    }
    if (step === 'done' && contract) {
      return (
        <UploadSuccessState
          contract={contract}
          bookingHref={bookingHref}
          onClose={onClose}
        />
      )
    }
    if (step === 'zones' && contract?.pdfDocument) {
      return (
        <ExternalZonesStep
          key={contract.pdfDocument.id}
          bookingIri={bookingIri}
          contract={contract}
          localFile={uploaded?.file ?? null}
          borrowerName={borrowerDisplayName(contract, booking)}
          onSent={onClose}
          onTouchedChange={setTouched}
        />
      )
    }
    return (
      <DocumentUploadStep
        bookingIri={bookingIri}
        term={term}
        reportMode={reportMode}
        signatories={sortedSignatories(
          booking.material?.mainOwnershipCircle?.contractSignatories
        )}
        onUploaded={onUploaded}
        onLater={onClose}
      />
    )
  }

  return (
    <>
      <DialogRoot
        open={open}
        onOpenChange={(event) => {
          if (!event.open) requestClose()
        }}
        size="full"
        // The step's toolbar and footer stay put while the document scrolls.
        scrollBehavior="inside"
        motionPreset="none"
        finalFocusEl={finalFocusEl}
        // The dismissable layer hears Escape first (capture phase): on a placed zone it
        // means "back to the zones panel", not "close the dialog".
        onEscapeKeyDown={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest('[data-zone-box]')
          )
            event.preventDefault()
        }}
      >
        <DialogContent>
          <DialogHeader borderBottomWidth="1px" py={3} pe={12}>
            <DialogTitle fontSize="md">
              {t(`${KEY}.title`, { term })}
            </DialogTitle>
          </DialogHeader>
          <DialogCloseTrigger aria-label={t(`${KEY}.close`)} />
          <DialogBody display="flex" flexDirection="column" py={6}>
            {renderStep()}
          </DialogBody>
        </DialogContent>
      </DialogRoot>
      <ConfirmDialog
        open={confirmCloseOpen}
        setOpen={setConfirmCloseOpen}
        title={t(`${KEY}.confirmClose.title`)}
        description={t(`${KEY}.confirmClose.description`)}
        onConfirm={() => {
          setConfirmCloseOpen(false)
          onClose()
        }}
        confirmLabelKey={`${KEY}.confirmClose.confirm`}
        isActive={false}
        progress={{ completed: 0, total: 0, percentage: 0 }}
      />
    </>
  )
}
