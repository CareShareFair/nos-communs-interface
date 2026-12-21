import { HStack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaBoxArchive, FaBoxOpen } from 'react-icons/fa6'
import { LuCheck, LuLock, LuPackageCheck, LuX } from 'react-icons/lu'

import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Button } from '@/components/ui/button'

import {
  type BulkTransition,
  commonBulkTransitions,
} from './bookingBulkTransitions'
import type { MyBookingRow } from './types'
import { useBookingsBulkArchive } from './useBookingsBulkArchive'
import { useBookingsBulkDecision } from './useBookingsBulkDecision'

/** How each transition's button looks; the accepting one stands out as on a row. */
const BUTTON: Record<
  BulkTransition,
  { icon: React.ReactNode; variant: 'solid' | 'outline'; palette: string }
> = {
  reject: { icon: <LuX />, variant: 'outline', palette: 'red' },
  confirm: { icon: <LuCheck />, variant: 'solid', palette: 'yellow' },
  return: { icon: <LuPackageCheck />, variant: 'solid', palette: 'green' },
  close: { icon: <LuLock />, variant: 'outline', palette: 'gray' },
}

type Props = {
  bookings: MyBookingRow[]
  /** The finished view brings archived bookings back instead of archiving. */
  unarchive: boolean
  bulkActions: ReturnType<typeof useBookingsBulkArchive>
  onDone: () => void
}

/**
 * What a lender does with several bookings at once: any transition the whole selection can take
 * (accept, refuse, confirm the return, close), and archiving it (or bringing it back).
 */
export const MyBookingsBulkBar = ({
  bookings,
  unarchive,
  bulkActions,
  onDone,
}: Props) => {
  const { t } = useTranslation()
  const decision = useBookingsBulkDecision(() => {
    bulkActions.clearSelection()
    onDone()
  })
  const [pending, setPending] = useState<BulkTransition | null>(null)

  const selected = bookings.filter((booking) =>
    bulkActions.selectedItemIds.includes(booking.id)
  )
  // Only what every selected booking can do: a mixed selection offers no transition.
  const transitions = commonBulkTransitions(selected)
  const busy = decision.running !== null || bulkActions.isActive

  return (
    <>
      <BulkActionBar
        selectedCount={bulkActions.selectedItemIds.length}
        onDelete={bulkActions.openDeleteDialog}
        // One batch at a time: no archiving while requests are being decided, and back.
        isDeleting={bulkActions.isActive || decision.running !== null}
        onClearSelection={bulkActions.clearSelection}
        actionLabel={unarchive ? t('global:unarchive') : t('global:archive')}
        actionIcon={unarchive ? <FaBoxOpen /> : <FaBoxArchive />}
        extraActions={
          transitions.length > 0 ? (
            <HStack gap={2}>
              {transitions.map((transition) => (
                <Button
                  key={transition}
                  size="sm"
                  variant={BUTTON[transition].variant}
                  colorPalette={BUTTON[transition].palette}
                  loading={decision.running === transition}
                  disabled={busy}
                  onClick={() => setPending(transition)}
                >
                  {BUTTON[transition].icon}
                  {t(`pooling.booking.listView.bulk.${transition}`, {
                    count: selected.length,
                  })}
                </Button>
              ))}
            </HStack>
          ) : undefined
        }
      />
      <ConfirmDialog
        title={unarchive ? t('global:unarchive') : t('global:archive')}
        description={t(
          unarchive
            ? 'pooling.booking.index.actions.unarchiveConfirmDescription'
            : 'pooling.booking.index.actions.archiveConfirmDescription',
          { count: bulkActions.selectedItemIds.length }
        )}
        progressText="global:progress"
        confirmLabelKey={unarchive ? 'global:unarchive' : 'global:archive'}
        confirmColorPalette={unarchive ? 'green' : 'yellow'}
        onConfirm={bulkActions.handleBatchDelete}
        open={bulkActions.isDeleteDialogOpen}
        setOpen={(v) =>
          v ? bulkActions.openDeleteDialog() : bulkActions.closeDeleteDialog()
        }
        isActive={bulkActions.isActive}
        progress={bulkActions.progress}
      />
      <ConfirmDialog
        title={t(`pooling.booking.listView.bulk.${pending ?? 'confirm'}Title`)}
        description={t(
          `pooling.booking.listView.bulk.${pending ?? 'confirm'}Description`,
          { count: selected.length }
        )}
        confirmLabelKey={`pooling.booking.action_${pending ?? 'confirm'}`}
        confirmColorPalette={BUTTON[pending ?? 'confirm'].palette}
        onConfirm={() => {
          const chosen = pending
          setPending(null)
          if (chosen) void decision.decide(chosen, selected)
        }}
        open={pending !== null}
        setOpen={(v) => {
          if (!v) setPending(null)
        }}
        isActive={decision.running !== null}
        progress={{ completed: 0, total: selected.length, percentage: 0 }}
      />
    </>
  )
}
