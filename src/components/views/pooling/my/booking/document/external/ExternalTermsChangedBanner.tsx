import { Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuFileUp } from 'react-icons/lu'

import { Alert } from '@/components/ui/alert'

import type { ExternalDocumentDialogStep } from './externalDocumentState'
import { ExternalReplaceConfirmDialog } from './ExternalReplaceConfirmDialog'
import {
  type ExternalReplaceState,
  useExternalReplaceActions,
} from './useExternalReplaceActions'

const KEY = 'pooling.booking.show.documents.external.termsChanged'

type ExternalTermsChangedBannerProps = {
  isOwner: boolean
  /** The replacement is offered to the owner while the document can still be replaced. */
  state: ExternalReplaceState
  /** A signature request is out: replacing the file cancels it, so it is confirmed first. */
  sent: boolean
  /** What the document calls itself ("Convention", "Contrat"…). */
  term: string
  onOpen: (step: ExternalDocumentDialogStep) => void
}

/**
 * The uploaded file states the terms it was produced with: once the booking moved on (counter
 * proposal, new dates), only a new file brings it up to date.
 */
export function ExternalTermsChangedBanner({
  isOwner,
  state,
  sent,
  term,
  onOpen,
}: ExternalTermsChangedBannerProps) {
  const { t } = useTranslation()
  const replace = useExternalReplaceActions({ state, sent, onOpen })
  const onReplace = replace.canReplace ? replace.requestReplace : undefined
  // A sealed document, or a closed booking, can no longer be replaced: the owner is told so.
  const hint = !isOwner
    ? 'borrowerHint'
    : onReplace
      ? 'ownerHint'
      : 'ownerLockedHint'

  return (
    <>
      <Alert
        status="warning"
        borderRadius="2xl"
        title={t(`${KEY}.title`)}
        endElement={
          onReplace ? (
            <Button
              size="sm"
              variant="outline"
              alignSelf="center"
              onClick={onReplace}
            >
              <LuFileUp />
              {t('pooling.booking.show.documents.external.replaceDocument')}
            </Button>
          ) : undefined
        }
      >
        {t(`${KEY}.${hint}`)}
      </Alert>
      <ExternalReplaceConfirmDialog
        open={replace.confirmOpen}
        setOpen={replace.setConfirmOpen}
        onConfirm={replace.confirmReplace}
        term={term}
      />
    </>
  )
}
