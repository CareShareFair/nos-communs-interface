import { Button } from '@chakra-ui/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFilePdf } from 'react-icons/fa'
import { LuDownload, LuFileUp, LuSignature } from 'react-icons/lu'

import { SplitButton } from '@/components/atoms/Button/SplitButton'

import { DocumentPlaceholderRow } from '../DocumentPlaceholderRow'
import type {
  ExternalDocumentDialogStep,
  ExternalDocumentPhase,
  ExternalDocumentState,
} from './externalDocumentState'

const KEY = 'pooling.booking.show.documents.external'

type ExternalDocumentPendingRowProps = {
  phase: ExternalDocumentPhase
  state: Pick<
    ExternalDocumentState,
    'canUpload' | 'canReplace' | 'canReplaceZones'
  >
  isOwner: boolean
  /** Whether the booking still accepts a document (confirmed or returned). */
  open: boolean
  /** What the document calls itself ("Convention", "Contrat"…, or the report label). */
  term: string
  /** Nobody signs it: the file is only shared with the borrower. */
  isReport?: boolean
  originalUrl: string | null
  onOpen: (step: ExternalDocumentDialogStep) => void
}

/**
 * The documents tab's contract row while the community has not finished its external
 * document: the file is missing, or the remaining signers' zones are not placed yet.
 */
export function ExternalDocumentPendingRow({
  phase,
  state,
  isOwner,
  open,
  term,
  isReport = false,
  originalUrl,
  onOpen,
}: ExternalDocumentPendingRowProps) {
  const { t } = useTranslation()

  const openOriginal = useCallback(() => {
    if (originalUrl) window.open(originalUrl, '_blank', 'noopener,noreferrer')
  }, [originalUrl])

  if (phase === 'awaitingUpload') {
    if (!open) {
      return (
        <DocumentPlaceholderRow
          icon={<LuFileUp size={16} />}
          title={term}
          badge={t(`${KEY}.notUploaded`)}
          subtitle={t(`${KEY}.notUploadedHint`)}
        />
      )
    }
    return (
      <DocumentPlaceholderRow
        icon={<LuFileUp size={16} />}
        title={term}
        subtitle={
          isOwner
            ? t(
                isReport
                  ? `${KEY}.awaitingUpload.ownerReportHint`
                  : `${KEY}.awaitingUpload.ownerHint`
              )
            : t(`${KEY}.awaitingUpload.borrowerHint`, { term })
        }
        badge={isOwner ? undefined : t(`${KEY}.notUploaded`)}
        action={
          state.canUpload ? (
            <Button
              size="sm"
              colorPalette="brand"
              onClick={() => onOpen('upload')}
            >
              <LuFileUp />
              {t(`${KEY}.awaitingUpload.cta`)}
            </Button>
          ) : undefined
        }
      />
    )
  }

  return (
    <DocumentPlaceholderRow
      icon={<FaFilePdf size={16} />}
      title={term}
      subtitle={
        isOwner
          ? t(
              open
                ? `${KEY}.zonesPending.ownerHint`
                : `${KEY}.zonesPending.notSent`
            )
          : t(`${KEY}.zonesPending.borrowerHint`)
      }
      action={
        state.canReplaceZones ? (
          <SplitButton
            size="sm"
            colorPalette="brand"
            buttonIcon={<LuSignature />}
            buttonLabel={t(`${KEY}.zonesPending.cta`)}
            onPrimaryClick={() => onOpen('zones')}
            menuItems={[
              {
                value: 'download-original',
                label: t('pooling.booking.show.documents.downloadOriginal'),
                onClick: openOriginal,
                disabled: !originalUrl,
              },
              ...(state.canReplace
                ? [
                    {
                      value: 'replace-document',
                      label: t(`${KEY}.replaceDocument`),
                      onClick: () => onOpen('upload'),
                    },
                  ]
                : []),
            ]}
          />
        ) : isOwner && originalUrl ? (
          // Never sent and no longer editable (closed booking): the file stays the owner's.
          <Button size="sm" variant="outline" onClick={openOriginal}>
            <LuDownload />
            {t('pooling.booking.show.documents.downloadOriginal')}
          </Button>
        ) : undefined
      }
    />
  )
}
