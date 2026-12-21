import { Box, Text, VStack } from '@chakra-ui/react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFileAlt, FaShieldAlt } from 'react-icons/fa'
import { LuQrCode } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { BookingLabelDocumentRow } from '@/domain/labels/BookingLabelDocumentRow'
import { useContractTemplatesFeature } from '@/hooks/featureFlags/useContractTemplatesFeature'
import { DocumentsPret } from '@/nosCommuns/documents/DocumentsPret'

import { BookingDocumentsHeader } from './BookingDocumentsHeader'
import { ContractDocumentReadyPanel } from './ContractDocumentReadyPanel'
import { ContractSigningDialog } from './ContractSigningDialog'
import { deriveBookingDocumentsState } from './deriveBookingDocumentsState'
import { resolveDocumensoLanguage } from './documensoLocale'
import { DocumentPlaceholderRow } from './DocumentPlaceholderRow'
import { ExternalDocumentPendingRow } from './external/ExternalDocumentPendingRow'
import {
  deriveExternalDocumentState,
  isUploadableStatus,
} from './external/externalDocumentState'
import { ExternalTermsChangedBanner } from './external/ExternalTermsChangedBanner'
import { LazyUploadBookingDocumentDialog } from './external/LazyUploadBookingDocumentDialog'
import { useExternalDocumentDialog } from './external/useExternalDocumentDialog'
import { InsuranceCertificateRow } from './InsuranceCertificateRow'
import type { BookingDocumentsSectionProps } from './types'
import { useBookingDocumentsLiveUpdates } from './useBookingDocumentsLiveUpdates'
import { useBookingDocumentsMutations } from './useBookingDocumentsMutations'
import { useDocumensoLanguage } from './useDocumensoLanguage'

const CONFIRMED_STATUSES = ['confirmed', 'returned', 'closed']

export function BookingDocumentsSection({
  booking,
  isOwner,
  bookingIri,
  bgCard,
  iframeBg,
  labelBooking,
  counterpartName,
  locale,
}: BookingDocumentsSectionProps) {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const [signatureDialogOpen, setSignatureDialogOpen] = useState(false)
  const [regenerateConfirmOpen, setRegenerateConfirmOpen] = useState(false)
  const titleRef = useRef<HTMLParagraphElement>(null)

  const derived = useMemo(
    () => deriveBookingDocumentsState(booking, isOwner),
    [booking, isOwner]
  )
  const contractTemplatesEnabled = useContractTemplatesFeature()
  const external = useMemo(
    () =>
      deriveExternalDocumentState(booking, isOwner, contractTemplatesEnabled),
    [booking, isOwner, contractTemplatesEnabled]
  )
  const {
    step: externalDialogStep,
    open: openExternalDocument,
    close: closeExternalDocument,
  } = useExternalDocumentDialog()

  const {
    onRegenerateContract,
    onSendForSignature,
    regenerating,
    sendingForSignature,
  } = useBookingDocumentsMutations({
    bookingId: booking.id,
    bookingIri,
  })

  const { refetchBooking } = useBookingDocumentsLiveUpdates({
    authToken: token ?? null,
    bookingIri,
    booking,
    derived: {
      contract: derived.contract,
      generationStatus: derived.generationStatus,
    },
  })

  const documensoLang = useMemo(
    () => resolveDocumensoLanguage(i18n.language),
    [i18n.language]
  )

  const { ready: languageReady, primer: languagePrimer } = useDocumensoLanguage(
    derived.signingUrl,
    documensoLang
  )

  const openContractOriginal = useCallback(() => {
    if (!derived.contractOriginalUrl) return
    window.open(derived.contractOriginalUrl, '_blank', 'noopener,noreferrer')
  }, [derived.contractOriginalUrl])

  const openSignedContract = useCallback(() => {
    if (!derived.contractSignedUrl) return
    window.open(derived.contractSignedUrl, '_blank', 'noopener,noreferrer')
  }, [derived.contractSignedUrl])

  const onExternalDocumentClose = useCallback(() => {
    closeExternalDocument()
    refetchBooking()
  }, [closeExternalDocument, refetchBooking])

  const onSignatureDialogOpenChange = useCallback(
    (open: boolean) => {
      setSignatureDialogOpen(open)
      if (!open) {
        refetchBooking()
      }
    },
    [refetchBooking]
  )

  const handleRegenerateClick = useCallback(() => {
    if (derived.wasSent) {
      setRegenerateConfirmOpen(true)
    } else {
      void onRegenerateContract(false)
    }
  }, [derived.wasSent, onRegenerateContract])

  const onConfirmRegenerate = useCallback(() => {
    setRegenerateConfirmOpen(false)
    void onRegenerateContract(true)
  }, [onRegenerateContract])

  const isConfirmed = CONFIRMED_STATUSES.includes(booking.status ?? '')
  const { contract, hasContractAction } = derived

  const termLabel = derived.term ?? t('pooling.booking.show.documents.contract')
  const contractLabel = derived.isReportOnly
    ? t('pooling.booking.show.documents.report')
    : termLabel

  const pendingBadge = t('pooling.booking.show.documents.pendingConfirmation')
  const notProvidedBadge = t('pooling.booking.show.documents.notProvided')

  return (
    <Box bg="bg.panel" borderWidth="2px" borderRadius="2xl" p={5}>
      <BookingDocumentsHeader titleRef={titleRef} term={contractLabel} />

      <VStack align="stretch" gap={3}>
        {isConfirmed && external.termsChanged ? (
          <ExternalTermsChangedBanner
            isOwner={isOwner}
            state={external}
            sent={derived.wasSent || !!contract?.sentForSignature}
            term={termLabel}
            onOpen={openExternalDocument}
          />
        ) : null}

        {/* Contract / report */}
        {!isConfirmed ? (
          <DocumentPlaceholderRow
            icon={<FaFileAlt size={16} />}
            title={contractLabel}
            badge={pendingBadge}
          />
        ) : contract && external.phase ? (
          <ExternalDocumentPendingRow
            phase={external.phase}
            state={external}
            isOwner={isOwner}
            open={isUploadableStatus(booking.status)}
            term={contractLabel}
            isReport={derived.isReportOnly}
            originalUrl={derived.contractOriginalUrl}
            onOpen={openExternalDocument}
          />
        ) : contract?.documentSource === 'External' && hasContractAction ? (
          <ContractDocumentReadyPanel
            booking={booking}
            isOwner={isOwner}
            derived={derived}
            external={external}
            onOpenExternal={openExternalDocument}
            onOpenSignatureDialog={() => setSignatureDialogOpen(true)}
            openContractOriginal={openContractOriginal}
            openSignedContract={openSignedContract}
            onRegenerateContract={handleRegenerateClick}
            onSendForSignature={onSendForSignature}
            regenerating={regenerating}
            sendingForSignature={sendingForSignature}
          />
        ) : (
          // Nos Communs (15 décembre 2026) : contrat créé d'un clic et signé dans le site,
          // récapitulatif ; plus d'erreur technique affichée.
          <DocumentsPret bookingIri={bookingIri} />
        )}

        {/* Insurance certificate */}
        {derived.borrowerInsuranceUrl ? (
          <InsuranceCertificateRow
            downloadUrl={derived.borrowerInsuranceUrl}
            fileName={derived.borrowerInsuranceName}
          />
        ) : (
          <DocumentPlaceholderRow
            icon={<FaShieldAlt size={16} />}
            title={t('pooling.booking.show.documents.insuranceCertificate')}
            // Nos Communs : l'attestation ne se génère pas, elle se dépose dans le profil ;
            // « Sera généré dès l'acceptation » contredisait « Non fourni ».
            subtitle={t(
              'pooling.booking.show.documents.insuranceNotProvidedHint'
            )}
            badge={notProvidedBadge}
          />
        )}

        {/* Printable QR label — available once the booking is accepted */}
        {isConfirmed ? (
          <BookingLabelDocumentRow
            booking={labelBooking}
            counterpartName={counterpartName}
            locale={locale}
          />
        ) : (
          <DocumentPlaceholderRow
            icon={<LuQrCode size={16} />}
            title={t('pooling.labels.bookingDocument.title')}
            badge={pendingBadge}
            subtitle={t('pooling.labels.bookingDocument.pending')}
          />
        )}
      </VStack>

      {!derived.isReportOnly && derived.signingUrl ? (
        <ContractSigningDialog
          open={signatureDialogOpen}
          onOpenChange={onSignatureDialogOpenChange}
          signingUrl={derived.signingUrl}
          languagePrimer={languagePrimer}
          languageReady={languageReady}
          bgCard={bgCard}
          iframeBg={iframeBg}
          title={t('pooling.booking.show.signature.fullscreenTitle', {
            term: termLabel,
          })}
          iframeTitle={t('pooling.booking.show.signature.iframeTitle', {
            term: termLabel,
          })}
        />
      ) : null}

      <LazyUploadBookingDocumentDialog
        bookingIri={bookingIri}
        step={externalDialogStep}
        onClose={onExternalDocumentClose}
        finalFocusEl={() => titleRef.current}
      />

      <ConfirmDialog
        open={regenerateConfirmOpen}
        setOpen={setRegenerateConfirmOpen}
        title={t('pooling.booking.show.contract.regenerateConfirm.title', {
          term: termLabel,
        })}
        description={t(
          'pooling.booking.show.contract.regenerateConfirm.description'
        )}
        onConfirm={onConfirmRegenerate}
        confirmLabelKey="pooling.booking.show.contract.regenerate"
        confirmColorPalette="yellow"
        isActive={regenerating}
        progress={{ completed: 0, total: 0, percentage: 0 }}
      />
    </Box>
  )
}
