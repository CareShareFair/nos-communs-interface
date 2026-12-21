import { Box, Button, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaFilePdf, FaSignature } from 'react-icons/fa'

import { SplitButton } from '@/components/atoms/Button/SplitButton'

import { ContractSignatureStatusText } from './ContractSignatureStatusText'
import type { BookingDocumentsDerived } from './deriveBookingDocumentsState'
import type { ExternalDocumentDialogStep } from './external/externalDocumentState'
import { ExternalReplaceConfirmDialog } from './external/ExternalReplaceConfirmDialog'
import {
  type ExternalReplaceState,
  useExternalReplaceActions,
} from './external/useExternalReplaceActions'
import type { BookingForDocuments } from './types'

type ContractDocumentReadyPanelProps = {
  booking: BookingForDocuments
  isOwner: boolean
  derived: Pick<
    BookingDocumentsDerived,
    | 'isReportOnly'
    | 'isExternal'
    | 'contractOriginalUrl'
    | 'contractSignedUrl'
    | 'signingUrl'
    | 'fullySigned'
    | 'signatureProvider'
    | 'wasSent'
    | 'term'
    | 'ownerNames'
  >
  /** Only for an uploaded (external) document. */
  external?: ExternalReplaceState
  onOpenExternal?: (step: ExternalDocumentDialogStep) => void
  onOpenSignatureDialog: () => void
  openContractOriginal: () => void
  openSignedContract: () => void
  onRegenerateContract: () => void
  onSendForSignature: () => void
  regenerating: boolean
  sendingForSignature: boolean
}

export function ContractDocumentReadyPanel({
  booking,
  isOwner,
  derived,
  external,
  onOpenExternal,
  onOpenSignatureDialog,
  openContractOriginal,
  openSignedContract,
  onRegenerateContract,
  onSendForSignature,
  regenerating,
  sendingForSignature,
}: ContractDocumentReadyPanelProps) {
  const { t } = useTranslation()
  const {
    isReportOnly,
    isExternal,
    contractOriginalUrl,
    contractSignedUrl,
    signingUrl,
    fullySigned,
    signatureProvider,
    wasSent,
    term,
    ownerNames,
  } = derived
  const borrowerName = booking.contract?.borrowerSignatoryName ?? null
  // Nothing regenerates an uploaded file: only a new upload replaces it.
  const canRegenerate = !isExternal && booking.status === 'confirmed'
  const replace = useExternalReplaceActions({
    state: external,
    sent: wasSent || !!booking.contract?.sentForSignature,
    onOpen: onOpenExternal,
  })

  return (
    <VStack
      align="stretch"
      gap={3}
      p={4}
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="2xl"
      bg="bg.panel"
    >
      <HStack gap={4} align="center" justify="space-between">
        <HStack gap={4} flex="1" minW={0}>
          <Flex
            w={10}
            h={10}
            borderRadius="xl"
            bg="whiteAlpha.100"
            _light={{ bg: 'blackAlpha.50' }}
            color="fg.muted"
            align="center"
            justify="center"
            flexShrink={0}
          >
            <FaFilePdf size={16} />
          </Flex>
          <VStack align="start" gap={0}>
            <Text fontWeight="semibold" fontSize="md">
              {isReportOnly
                ? t('pooling.booking.show.documents.report')
                : (term ?? t('pooling.booking.show.documents.contract'))}
            </Text>
            <ContractSignatureStatusText
              status={booking.contractSignatureStatus}
              ownerNames={ownerNames}
              borrowerName={borrowerName}
            />
          </VStack>
        </HStack>

        {!isReportOnly && (signingUrl || contractSignedUrl) ? (
          <Box flexShrink={0}>
            <SplitButton
              colorPalette={
                fullySigned && contractSignedUrl ? 'green' : 'yellow'
              }
              variant={fullySigned && contractSignedUrl ? 'outline' : 'solid'}
              buttonIcon={
                fullySigned && contractSignedUrl ? (
                  <FaFilePdf />
                ) : (
                  <FaSignature />
                )
              }
              buttonLabel={
                fullySigned && contractSignedUrl
                  ? t('pooling.booking.show.signature.downloadSigned')
                  : t('pooling.booking.show.documents.sign')
              }
              onPrimaryClick={
                fullySigned && contractSignedUrl
                  ? openSignedContract
                  : onOpenSignatureDialog
              }
              menuItems={[
                {
                  value: 'download-original',
                  label: t('pooling.booking.show.documents.downloadOriginal'),
                  onClick: openContractOriginal,
                  disabled: !contractOriginalUrl,
                },
                ...(isOwner && canRegenerate
                  ? [
                      {
                        value: 'regenerate-pdf',
                        label: t('pooling.booking.show.contract.regenerate'),
                        onClick: () => {
                          void onRegenerateContract()
                        },
                      },
                    ]
                  : []),
                ...replace.menuItems,
              ]}
            />
          </Box>
        ) : (isReportOnly || replace.menuItems.length > 0) &&
          contractOriginalUrl ? (
          <Box flexShrink={0}>
            <SplitButton
              colorPalette="brand"
              variant="surface"
              buttonIcon={<FaFilePdf />}
              buttonLabel={t('pooling.booking.show.documents.download')}
              onPrimaryClick={openContractOriginal}
              menuItems={[
                ...(canRegenerate
                  ? [
                      {
                        value: 'regenerate-report',
                        label: t(
                          'pooling.booking.show.documents.regenerateFile'
                        ),
                        onClick: () => {
                          void onRegenerateContract()
                        },
                      },
                    ]
                  : []),
                ...replace.menuItems,
              ]}
            />
          </Box>
        ) : null}
      </HStack>

      <HStack gap={2} wrap="wrap">
        {!isReportOnly && !signatureProvider && isOwner && !isExternal ? (
          <Button
            size="sm"
            variant="solid"
            colorPalette="brand"
            onClick={() => {
              void onSendForSignature()
            }}
            loading={sendingForSignature}
          >
            <FaSignature />
            {t('pooling.booking.show.signature.send')}
          </Button>
        ) : null}
      </HStack>

      <ExternalReplaceConfirmDialog
        open={replace.confirmOpen}
        setOpen={replace.setConfirmOpen}
        onConfirm={replace.confirmReplace}
        term={term ?? t('pooling.booking.show.documents.contract')}
      />
    </VStack>
  )
}
