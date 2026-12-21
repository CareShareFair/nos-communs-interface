import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'

const KEY = 'pooling.booking.show.documents.external'

type Props = {
  open: boolean
  setOpen: (open: boolean) => void
  onConfirm: () => void
  /** What the document calls itself ("Convention", "Contrat"…). */
  term: string
}

/** Replacing a document sent for signature cancels the request: asked once, wherever from. */
export function ExternalReplaceConfirmDialog({
  open,
  setOpen,
  onConfirm,
  term,
}: Props) {
  const { t } = useTranslation()

  return (
    <ConfirmDialog
      open={open}
      setOpen={setOpen}
      title={t(`${KEY}.replaceConfirm.title`, { term })}
      description={t(`${KEY}.replaceConfirm.description`)}
      onConfirm={onConfirm}
      confirmLabelKey={`${KEY}.replaceDocument`}
      confirmColorPalette="yellow"
      isActive={false}
      progress={{ completed: 0, total: 0, percentage: 0 }}
    />
  )
}
