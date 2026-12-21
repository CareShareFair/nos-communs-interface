import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'

import type { SaveImpactDialogProps } from './useMaterialSaveImpactConfirm'

const NO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

export const MaterialSaveImpactDialog = ({
  dialog,
}: {
  dialog: SaveImpactDialogProps
}) => (
  <ConfirmDialog
    title={dialog.title}
    description={dialog.description}
    confirmLabelKey={dialog.confirmLabelKey}
    confirmColorPalette={dialog.confirmColorPalette}
    onConfirm={dialog.onConfirm}
    open={dialog.open}
    setOpen={dialog.setOpen}
    isActive={false}
    progress={NO_PROGRESS}
  />
)
